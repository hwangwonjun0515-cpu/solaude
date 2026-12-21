from pydantic import BaseModel, Field


# 메일 쓰기 화면에서 보내는 값
class MailDraft(BaseModel):
    to: str = Field(max_length=254, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    subject: str = Field(min_length=1, max_length=200)
    content: str = Field(min_length=1, max_length=20000)
