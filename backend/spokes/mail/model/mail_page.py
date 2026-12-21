from pydantic import BaseModel

from backend.spokes.mail.model.mail_summary import MailSummary


# 메일 목록 한 페이지 (최신 메일이 먼저)
class MailPage(BaseModel):
    page: int
    page_size: int
    total: int
    mails: list[MailSummary]
