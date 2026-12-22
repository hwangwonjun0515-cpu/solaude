from pydantic import BaseModel, Field

from ...domain.entities.allocation_request_entity import AllocationStrategy


# POST /seoul/allocation 요청·응답: 화면의 시뮬레이션 설정
class AllocationParams(BaseModel):
    year: int = Field(ge=1, le=9999)
    total: int = Field(ge=1)
    minimum: int = Field(ge=0)
    maximum: int = Field(ge=1)
    strategy: AllocationStrategy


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


# 지표별 5분위 (0 낮음 ~ 4 높음): 지도 색칠에 쓴다
class MetricLevels(BaseModel):
    crime_count: int = Field(ge=0, le=4)
    crime_per_10k: int = Field(ge=0, le=4)
    arrest_count: int = Field(ge=0, le=4)
    cctv_count: int = Field(ge=0, le=4)
    population: int = Field(ge=0, le=4)


# GET /seoul/map 응답 한 줄: 구 하나의 지표와 경계
class DistrictMap(BaseModel):
    district: str
    crime_count: int
    arrest_count: int
    crime_per_10k: float
    cctv_count: int
    population: int
    station_lat: float
    station_lng: float
    levels: MetricLevels
    # 구 경계 바깥 고리의 [경도, 위도] 좌표 목록
    boundary: list[list[float]]


# GET /cctv 응답 한 줄: 구 이름과 2025년 CCTV 개수
class DistrictCctvResponse(BaseModel):
    district: str
    cctv_count: int = Field(ge=0)


# GET /crime 응답 한 줄: 구 이름과 2021년 범죄 5종별 발생·검거 수
class DistrictCrimeResponse(BaseModel):
    district: str
    murder_count: int = Field(ge=0)
    murder_arrest: int = Field(ge=0)
    robbery_count: int = Field(ge=0)
    robbery_arrest: int = Field(ge=0)
    sexual_assault_count: int = Field(ge=0)
    sexual_assault_arrest: int = Field(ge=0)
    theft_count: int = Field(ge=0)
    theft_arrest: int = Field(ge=0)
    violence_count: int = Field(ge=0)
    violence_arrest: int = Field(ge=0)


# GET /population 응답 한 줄: 구 이름과 2025년 인구 수
class DistrictPopulationResponse(BaseModel):
    district: str
    population: int = Field(ge=0)
