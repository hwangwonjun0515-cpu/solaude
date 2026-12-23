from pydantic import BaseModel


# 이메일 로그인 화면에서 보내는 값
class AuthModel(BaseModel):
    email: str
    password: str


# GET /me 응답: 비로그인이면 email은 null, 나머지는 false
# is_admin = 관리자 화면에 들어오는 팀원 (Supabase users.is_admin), is_owner = 메일함까지 쓰는 주인 (Supabase users.is_owner)
# is_workspace_member = 작업장에 들어오는 우리 팀원 (Supabase users.team)
class MeResponse(BaseModel):
    email: str | None
    is_admin: bool
    is_owner: bool
    is_workspace_member: bool
