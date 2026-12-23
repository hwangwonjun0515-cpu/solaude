from ..dtos.game_lab_dto import GameLabRoutine
from ..ports.game_lab_repository_port import GameLabError, GameLabRepositoryPort


# 게임 개발실: 루틴 지시문을 보고 저장한다. 저장만 하고 실행하지는 않는다
class GameLabInteractor:
    def __init__(self, repository: GameLabRepositoryPort):
        self.repository = repository

    async def get_routine(self) -> GameLabRoutine:
        return await self.repository.get_routine()

    async def save_routine(self, content: str) -> GameLabRoutine:
        if not await self.repository.save_routine(content):
            raise GameLabError("루틴을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.")
        return await self.repository.get_routine()
