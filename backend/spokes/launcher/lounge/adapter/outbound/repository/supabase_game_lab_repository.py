from shared.auth.service.auth_service import AuthService

from ....use_cases.dtos.game_lab_dto import GameLabRoutine
from ....use_cases.ports.game_lab_repository_port import GameLabError, GameLabRepositoryPort


# Supabase DB 함수 game_lab_*(): 함수가 로그인한 사람이 주인인지 다시 확인한다
# (정의: backend/supabase/migrations/20261223_game_lab_routine.sql)
class SupabaseGameLabRepository(GameLabRepositoryPort):
    def __init__(self, token: str):
        self.token = token

    async def call(self, function: str, body: dict):
        result = await AuthService().request("POST", f"rpc/{function}", token=self.token, body=body, base="rest/v1")
        if not result.is_success:
            raise GameLabError("게임 개발실에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.")
        return result.json()

    async def get_routine(self) -> GameLabRoutine:
        return GameLabRoutine.model_validate(await self.call("game_lab_routine", {}))

    async def save_routine(self, content: str) -> bool:
        return await self.call("game_lab_save_routine", {"new_content": content})
