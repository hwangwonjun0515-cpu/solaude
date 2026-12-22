from ...domain.entities.allocation_request_entity import AllocationRequestEntity
from ..dtos.seoul_dto import AllocationParams

DISTRICT_COUNT = 25


class AllocationInteractor:

    def __init__(self):
        pass

    def create_request(self, params: AllocationParams) -> AllocationRequestEntity:
        # 화면이 보낸 설정을 검사한 뒤 AllocationRequestEntity 프로퍼티에 담는다
        if params.minimum > params.maximum:
            raise ValueError("자치구별 최소 대수를 최대 대수 이하로 설정해 주세요.")
        low, high = params.minimum * DISTRICT_COUNT, params.maximum * DISTRICT_COUNT
        if not low <= params.total <= high:
            raise ValueError(f"{DISTRICT_COUNT}개 구에 배분하려면 신규 설치 목표를 {low:,}~{high:,}대 범위로 설정해 주세요.")

        request = AllocationRequestEntity()
        request.year = params.year
        request.total = params.total
        request.minimum = params.minimum
        request.maximum = params.maximum
        request.strategy = params.strategy
        return request

    def to_params(self, request: AllocationRequestEntity) -> AllocationParams:
        return AllocationParams(
            year=request.year,
            total=request.total,
            minimum=request.minimum,
            maximum=request.maximum,
            strategy=request.strategy,
        )
