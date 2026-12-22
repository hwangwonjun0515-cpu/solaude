from pydantic import BaseModel


# 이메일 로그인 화면에서 보내는 값
class AuthModel(BaseModel):
    email: str
    password: str


# GET /me 응답: 비로그인이면 email은 null, is_admin은 false
class MeResponse(BaseModel):
    email: str | None
    is_admin: bool
