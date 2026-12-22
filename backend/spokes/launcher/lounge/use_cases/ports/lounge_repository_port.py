from abc import ABC, abstractmethod

from ..dtos.lounge_dto import LoungeMember


class MemberLoadError(RuntimeError):
    """회원 목록을 받지 못했을 때"""


class LoungeRepositoryPort(ABC):
    @abstractmethod
    async def list_members(self) -> list[LoungeMember]:
        ...
