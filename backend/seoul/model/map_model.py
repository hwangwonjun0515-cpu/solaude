from pydantic import BaseModel, Field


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
