from pydantic import BaseModel

from .allocation_request import AllocationParams


# 구 하나의 배분 결과
class DistrictAllocation(BaseModel):
    district: str
    allocated: int
    cctv_before: int
    cctv_after: int
    arrest_rate_before: float  # %
    arrest_rate_after: float  # % (추정)


# POST /seoul/optimize 응답: 검거율을 최대로 만드는 구별 배분
class AllocationResult(BaseModel):
    params: AllocationParams
    arrest_rate_before: float  # 서울 전체 검거율 %
    arrest_rate_after: float  # 배분 후 서울 전체 추정 검거율 %
    added_arrests: float  # 추정 추가 검거 건수
    districts: list[DistrictAllocation]  # 배분 대수가 많은 순
