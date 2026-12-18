from pydantic import BaseModel


# 아코디언을 펼쳤을 때 보이는 메일 본문
class MailDetail(BaseModel):
    uid: str
    sender: str
    to: str
    subject: str
    date: str
    content: str  # 텍스트 본문 (HTML 메일은 태그를 지운 글자만)
    attachments: list[str]  # 첨부파일 이름
