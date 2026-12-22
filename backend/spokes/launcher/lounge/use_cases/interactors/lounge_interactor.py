from ..dtos.lounge_dto import LoungeMember
from ..ports.lounge_repository_port import LoungeRepositoryPort


# 라운지에 나올 회원 목록
class LoungeInteractor:
    def __init__(self, repository: LoungeRepositoryPort):
        self.repository = repository

    async def list_members(self) -> list[LoungeMember]:
        return await self.repository.list_members()
