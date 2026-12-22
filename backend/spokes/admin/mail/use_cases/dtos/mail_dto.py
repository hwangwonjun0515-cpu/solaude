from pydantic import BaseModel, Field


# 메일 목록 한 줄: 아코디언 제목에 보이는 값
class MailSummary(BaseModel):
    uid: str
    sender: str
    subject: str
    date: str  # ISO 8601, 날짜를 읽지 못하면 빈 문자열


# 아코디언을 펼쳤을 때 보이는 메일 본문
class MailDetail(BaseModel):
    uid: str
    sender: str
    to: str
    subject: str
    date: str
    content: str  # 텍스트 본문 (HTML 메일은 태그를 지운 글자만)
    attachments: list[str]  # 첨부파일 이름


# 메일 쓰기 화면에서 보내는 값
class MailDraft(BaseModel):
    to: str = Field(max_length=254, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    subject: str = Field(min_length=1, max_length=200)
    content: str = Field(min_length=1, max_length=20000)


# 메일 목록 한 페이지 (최신 메일이 먼저)
class MailPage(BaseModel):
    page: int
    page_size: int
    total: int
    mails: list[MailSummary]


# 주소록 한 줄: Supabase public.users에 등록된 회원
class Contact(BaseModel):
    name: str | None
    email: str | None
    team: str | None
    is_admin: bool
