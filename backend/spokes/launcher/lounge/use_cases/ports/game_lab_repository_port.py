from abc import ABC, abstractmethod

from ..dtos.game_lab_dto import GameLabRoutine


class GameLabError(RuntimeError):
    """루틴을 읽거나 저장하지 못했을 때"""


class GameLabRepositoryPort(ABC):
    @abstractmethod
    async def get_routine(self) -> GameLabRoutine:
        ...

    # 저장하지 못했으면 False
    @abstractmethod
    async def save_routine(self, content: str) -> bool:
        ...
