from typing import Literal

from pydantic import BaseModel, Field

# 배분 전략: 균등, 비례, 가중치, 탐욕 알고리즘, 정수계획법, 유전 알고리즘
AllocationStrategy = Literal["equal", "proportional", "weighted", "greedy", "integer_programming", "genetic"]


# POST /seoul/allocation 요청·응답: 화면의 시뮬레이션 설정
class AllocationParams(BaseModel):
    year: int = Field(ge=1, le=9999)
    total: int = Field(ge=1)
    minimum: int = Field(ge=0)
    maximum: int = Field(ge=1)
    strategy: AllocationStrategy


class AllocationRequest:
    # 검사를 통과한 설정 값을 프로퍼티로 담는다 (AllocationService.create_request가 채운다)

    def __init__(self):
        self._year: int | None = None
        self._total: int | None = None
        self._minimum: int | None = None
        self._maximum: int | None = None
        self._strategy: AllocationStrategy | None = None

    @property
    def year(self) -> int | None:
        return self._year

    @year.setter
    def year(self, value: int) -> None:
        self._year = value

    @property
    def total(self) -> int | None:
        return self._total

    @total.setter
    def total(self, value: int) -> None:
        self._total = value

    @property
    def minimum(self) -> int | None:
        return self._minimum

    @minimum.setter
    def minimum(self, value: int) -> None:
        self._minimum = value

    @property
    def maximum(self) -> int | None:
        return self._maximum

    @maximum.setter
    def maximum(self, value: int) -> None:
        self._maximum = value

    @property
    def strategy(self) -> AllocationStrategy | None:
        return self._strategy

    @strategy.setter
    def strategy(self, value: AllocationStrategy) -> None:
        self._strategy = value
