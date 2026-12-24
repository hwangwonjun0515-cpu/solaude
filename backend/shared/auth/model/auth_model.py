from pydantic import BaseModel, Field

EMAIL_PATTERN = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"


# 이메일 로그인 화면에서 보내는 값
class AuthModel(BaseModel):
    email: str
    password: str


# 회원가입·첫 로그인·비밀번호 찾기: 인증코드를 받을 이메일
class CodeRequest(BaseModel):
    email: str = Field(max_length=254, pattern=EMAIL_PATTERN)


# 메일로 받은 인증코드 확인 (코드 길이는 Supabase 설정에 따라 6~10자리)
class CodeVerifyRequest(BaseModel):
    email: str = Field(max_length=254, pattern=EMAIL_PATTERN)
    code: str = Field(pattern=r"^[0-9]{6,10}$")


# 비밀번호 설정·변경. current_password는 비밀번호로 로그인한 사람만 필요하다 (MeResponse.needs_current_password)
# 72자: Supabase가 쓰는 bcrypt의 최대 길이
class PasswordRequest(BaseModel):
    current_password: str | None = Field(default=None, max_length=72)
    new_password: str = Field(min_length=8, max_length=72)


# GET /me 응답: 비로그인이면 email은 null, 나머지는 false
# is_admin = 관리자 화면에 들어오는 팀원 (Supabase users.is_admin), is_owner = 메일함까지 쓰는 주인 (Supabase users.is_owner)
# is_workspace_member = 작업장에 들어오는 우리 팀원 (Supabase users.team)
class MeResponse(BaseModel):
    email: str | None
    is_admin: bool
    is_owner: bool
    is_workspace_member: bool
    needs_current_password: bool = False  # 비밀번호를 바꿀 때 현재 비밀번호를 물어야 하는지
