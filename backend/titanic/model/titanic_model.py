from pydantic import BaseModel


class TitanicModel():
    def __init__(self):
        pass


# GET /titanic 응답 계약: 프론트의 TitanicSummary 타입과 필드명이 같아야 한다
class TitanicSummary(BaseModel):
    count: int
    test_count: int
    survivor_count: int
    survival_rate: float
