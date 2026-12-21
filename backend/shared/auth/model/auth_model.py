from pydantic import BaseModel


# 이메일 로그인 화면에서 보내는 값
class AuthModel(BaseModel):
    email: str
    password: str
