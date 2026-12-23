from shared.auth.service.auth_service import AuthService

from ....use_cases.dtos.lounge_dto import LoungeMember
from ....use_cases.ports.lounge_repository_port import LoungeRepositoryPort, MemberLoadError


# Supabase DB 함수 lounge_members()는 회원의 이름·팀만 돌려주므로, 누가 주인인지는 workspace_state()의 팀장(is_leader = users.is_owner)으로 안다
# (users.id는 로그인한 사람에게도 읽기 권한이 없어 테이블에서 직접 읽을 수 없다)
class SupabaseLoungeRepository(LoungeRepositoryPort):
    def __init__(self, token: str):
        self.token = token

    async def list_members(self) -> list[LoungeMember]:
        members = await self.read("rpc/lounge_members")
        owner_ids = {row["id"] for row in (await self.read("rpc/workspace_state"))["members"] if row["is_leader"]}
        # 주인을 모른 채 진행하면 주인 아바타가 에이전트로 바뀔 수 있다
        if not owner_ids:
            raise MemberLoadError("라운지 주인을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.")
        return [LoungeMember(id=row["id"], name=row["name"], team=row.get("team"), is_owner=row["id"] in owner_ids) for row in members]

    async def read(self, path: str):
        result = await AuthService().request("GET", path, token=self.token, base="rest/v1")
        if not result.is_success:
            raise MemberLoadError("라운지를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.")
        return result.json()
