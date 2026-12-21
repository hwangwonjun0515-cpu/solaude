from pydantic import BaseModel


# 메일 목록 한 줄: 아코디언 제목에 보이는 값
class MailSummary(BaseModel):
    uid: str
    sender: str
    subject: str
    date: str  # ISO 8601, 날짜를 읽지 못하면 빈 문자열
