from shared.auth.service.auth_service import AuthService

from ....use_cases.dtos.lounge_dto import LoungeMember
from ....use_cases.ports.lounge_repository_port import LoungeRepositoryPort, MemberLoadError


# Supabase DB 함수 lounge_members(): 로그인한 사람에게 회원의 이름·팀만 돌려준다
class SupabaseLoungeRepository(LoungeRepositoryPort):
    def __init__(self, token: str):
        self.token = token

    async def list_members(self) -> list[LoungeMember]:
        result = await AuthService().request("GET", "rpc/lounge_members", token=self.token, base="rest/v1")
        if not result.is_success:
            raise MemberLoadError("라운지 회원을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.")
        return [LoungeMember(id=row["id"], name=row["name"], team=row.get("team")) for row in result.json()]
