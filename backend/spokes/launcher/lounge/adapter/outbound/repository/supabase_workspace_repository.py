from shared.auth.service.auth_service import AuthService

from ....use_cases.dtos.workspace_dto import MoveRequest, WorkspaceState
from ....use_cases.ports.workspace_repository_port import WorkspaceError, WorkspaceRepositoryPort


# Supabase DB 함수 workspace_*(): 테이블을 직접 읽지 않고, 함수가 로그인한 사람이 우리 팀인지 다시 확인한다
# (정의: backend/supabase/migrations/20261223_workspace_presence_and_meeting.sql, 20261223_workspace_meeting_agent.sql, 20261223_workspace_moves.sql, 20261224_workspace_member_agent.sql)
class SupabaseWorkspaceRepository(WorkspaceRepositoryPort):
    def __init__(self, token: str):
        self.token = token

    async def call(self, function: str, body: dict):
        result = await AuthService().request("POST", f"rpc/{function}", token=self.token, body=body, base="rest/v1")
        if not result.is_success:
            raise WorkspaceError("작업장에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.")
        return result.json()

    async def get_state(self) -> WorkspaceState:
        return WorkspaceState.model_validate(await self.call("workspace_state", {}))

    async def set_meeting(self, joined: bool, agent_name: str | None) -> bool:
        return await self.call("workspace_set_meeting", {"joined": joined, "agent": agent_name})

    async def move_member(self, move: MoveRequest) -> bool:
        return await self.call("workspace_move_member", {"member": move.member_id, "to_x": move.x, "to_z": move.z, "from_height": move.height})

    async def send_message(self, content: str) -> bool:
        return await self.call("workspace_send_message", {"message": content})
