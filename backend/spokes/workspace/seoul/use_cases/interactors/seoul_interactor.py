import heapq
import math

import numpy as np

from ...domain.entities.seoul_entity import SeoulEntity
from ..dtos.seoul_dto import AllocationParams, AllocationResult, DistrictAllocation
from ..ports.seoul_map_repository_port import SeoulMapRepositoryPort
from .allocation_interactor import AllocationInteractor
from .map_interactor import MapInteractor


class SeoulInteractor:
    # 설정(총 대수, 구별 최소·최대)을 받아 서울 전체 검거율이 가장 높아지는 구별 CCTV 배분을 계산한다
    #
    # 추정 모델 (실습용): 25개 구로 검거율(%) = a + b × ln(인구 1천 명당 CCTV) 를 최소제곱 회귀한다.
    #   구 i에 새 CCTV x대를 놓으면 인구는 그대로이므로 검거율이 b × ln((CCTV + x) / CCTV) %p 오른다고 본다.
    #   추가 검거 = 범죄 건수 × 그 상승분. x가 늘수록 1대당 효과가 줄어드는(오목한) 함수라서,
    #   최소 대수부터 시작해 "1대 더 놓았을 때 추가 검거가 가장 큰 구"에 한 대씩 주는 방식이 정확한 최적 정수해다.
    #   범죄 건수는 고정이므로 추가 검거 최대 = 서울 전체 검거율 최대.

    def __init__(self, map_repository: SeoulMapRepositoryPort):
        self.allocation_service = AllocationInteractor()
        self.map_service = MapInteractor(map_repository)

    @staticmethod
    def fit_slope(models: list[SeoulEntity]) -> float:
        # 검거율(%)을 ln(인구 1천 명당 CCTV)로 회귀한 기울기 b
        density = np.log([model.cctv_count / model.population * 1000 for model in models])
        arrest_rate = [model.arrest_count / model.crime_count * 100 for model in models]
        slope, _ = np.polyfit(density, arrest_rate, 1)
        if slope <= 0:
            raise ValueError("CCTV가 많을수록 검거율이 높다는 관계가 데이터에 없어 배분을 계산할 수 없습니다.")
        return float(slope)

    def _rate_gain(self, model: SeoulEntity, count: int) -> float:
        # count대를 더 놓았을 때 검거율 상승분 (%p)
        return self.slope * math.log((model.cctv_count + count) / model.cctv_count)

    def _added_arrests(self, model: SeoulEntity, count: int) -> float:
        return model.crime_count * self._rate_gain(model, count) / 100

    def _next_gain(self, model: SeoulEntity, count: int) -> float:
        # count대에서 1대를 더 놓을 때 늘어나는 추정 검거 수
        return self._added_arrests(model, count + 1) - self._added_arrests(model, count)

    def optimize(self, params: AllocationParams) -> AllocationResult:
        request = self.allocation_service.create_request(params)  # 최소·최대·총 대수 범위 검사
        models = self.map_service.seoul_models()
        self.slope = self.fit_slope(models)

        allocation = {model.district: request.minimum for model in models}
        remaining = request.total - request.minimum * len(models)

        # 추가 검거가 큰 순서로 꺼내도록 음수로 넣는다 (같으면 구 이름순)
        heap = [(-self._next_gain(model, request.minimum), model.district) for model in models
                if request.minimum < request.maximum]
        heapq.heapify(heap)
        by_name = {model.district: model for model in models}
        while remaining > 0:
            if not heap:
                raise ValueError("구별 최대 대수 안에서 목표 대수를 모두 배분할 수 없습니다.")
            _, district = heapq.heappop(heap)
            allocation[district] += 1
            remaining -= 1
            if allocation[district] < request.maximum:
                heapq.heappush(heap, (-self._next_gain(by_name[district], allocation[district]), district))

        total_crime = sum(model.crime_count for model in models)
        total_arrest = sum(model.arrest_count for model in models)
        added = sum(self._added_arrests(model, allocation[model.district]) for model in models)

        districts = [
            DistrictAllocation(
                district=model.district,
                allocated=allocation[model.district],
                cctv_before=model.cctv_count,
                cctv_after=model.cctv_count + allocation[model.district],
                arrest_rate_before=round(model.arrest_count / model.crime_count * 100, 2),
                arrest_rate_after=round(
                    model.arrest_count / model.crime_count * 100 + self._rate_gain(model, allocation[model.district]), 2,
                ),
            )
            for model in models
        ]
        districts.sort(key=lambda row: (-row.allocated, row.district))

        return AllocationResult(
            params=self.allocation_service.to_params(request),
            arrest_rate_before=round(total_arrest / total_crime * 100, 2),
            arrest_rate_after=round((total_arrest + added) / total_crime * 100, 2),
            added_arrests=round(added, 1),
            districts=districts,
        )
