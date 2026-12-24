from shared.auth.service.auth_service import AuthService

from ....use_cases.dtos.workspace_dto import MoveRequest, WorkspaceFile, WorkspaceState
from ....use_cases.ports.workspace_repository_port import WorkspaceError, WorkspaceRepositoryPort


BUCKET = "workspace-files"  # 비공개 저장소. 회의에 참가 중인 우리 팀원만 읽고 쓴다


# Supabase DB 함수 workspace_*(): 테이블을 직접 읽지 않고, 함수가 로그인한 사람이 우리 팀인지 다시 확인한다
# (정의: backend/supabase/migrations/20261223_workspace_presence_and_meeting.sql, 20261223_workspace_meeting_agent.sql, 20261223_workspace_moves.sql, 20261224_workspace_member_agent.sql, 20261224_workspace_files.sql)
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

    async def send_file(self, file: WorkspaceFile, content: bytes) -> bool:
        result = await AuthService().request("POST", f"object/{BUCKET}/{file.path}", token=self.token, content=content, base="storage/v1")
        if not result.is_success:
            # 회의에 참가 중이 아니면 저장소가 거절한다 (Storage는 권한 거절을 400으로 감싸 보내기도 한다)
            if result.status_code == 403 or str(result.json().get("statusCode")) == "403":
                return False
            raise WorkspaceError("파일을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.")
        return await self.call("workspace_send_file", {"name": file.name, "path": file.path, "size": len(content)})

    async def get_file(self, message_id: int) -> tuple[str, bytes] | None:
        found = await self.call("workspace_file", {"message_id": message_id})
        if found is None:
            return None
        file = WorkspaceFile.model_validate(found)
        result = await AuthService().request("GET", f"object/authenticated/{BUCKET}/{file.path}", token=self.token, base="storage/v1")
        if not result.is_success:
            raise WorkspaceError("파일을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.")
        return file.name, result.content
