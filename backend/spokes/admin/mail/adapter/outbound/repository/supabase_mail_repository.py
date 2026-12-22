from shared.auth.service.auth_service import AuthService

from ....use_cases.dtos.mail_dto import Contact

CONTACT_QUERY = "users?select=name,email,team,is_admin&order=team.asc,name.asc"


class ContactLoadError(RuntimeError):
    """Supabase에서 회원 목록을 받지 못했을 때"""


# 주소록: Supabase public.users의 회원 목록
# 로그인한 사람의 토큰으로 읽으므로 DB 정책(RLS)을 그대로 따른다: is_admin인 회원만 전체 목록, 아니면 자기 행만
class SupabaseMailRepository:
    def __init__(self, token: str):
        self.token = token

    async def list_contacts(self) -> list[Contact]:
        result = await AuthService().request("GET", CONTACT_QUERY, token=self.token, base="rest/v1")
        if not result.is_success:
            raise ContactLoadError("주소록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.")
        return [
            Contact(name=row.get("name"), email=row.get("email"), team=row.get("team"), is_admin=row.get("is_admin") is True)
            for row in result.json()
        ]
