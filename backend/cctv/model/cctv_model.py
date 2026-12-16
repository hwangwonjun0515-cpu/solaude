from pydantic import BaseModel, Field


# GET /cctv 응답 계약: 프론트 타입과 필드명이 같아야 한다
class CctvModel(BaseModel):
    title: str = "Cctv"
    count: int = Field(0, ge=0)


# POST /cctv/increment 요청: 현재 상태를 받아 count를 1 올린다
class CctvIncrementRequest(BaseModel):
    title: str = Field("Cctv", max_length=100)
    count: int = Field(0, ge=0)
