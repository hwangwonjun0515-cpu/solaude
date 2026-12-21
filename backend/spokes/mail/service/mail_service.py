import html
import imaplib
import os
import re
import smtplib
from email import message_from_bytes, policy
from email.message import EmailMessage
from email.utils import parsedate_to_datetime

from backend.spokes.mail.model.mail_detail import MailDetail
from backend.spokes.mail.model.mail_draft import MailDraft
from backend.spokes.mail.model.mail_page import MailPage
from backend.spokes.mail.model.mail_summary import MailSummary

PAGE_SIZE = 20
UID_PATTERN = re.compile(rb"UID (\d+)")
TAG_PATTERN = re.compile(r"<[^>]+>")


class MailConfigError(RuntimeError):
    """SMTP_USER / SMTP_APP_PASSWORD가 없을 때"""


# 운영자 Gmail 메일함: 목록·본문은 IMAP으로 읽고, 쓰기는 SMTP로 보낸다
class MailService:
    def __init__(self):
        self.user = os.getenv("SMTP_USER")
        self.password = os.getenv("SMTP_APP_PASSWORD")
        if not self.user or not self.password:
            raise MailConfigError("메일 설정이 아직 되어 있지 않습니다.")

    def _open_inbox(self) -> imaplib.IMAP4_SSL:
        imap = imaplib.IMAP4_SSL("imap.gmail.com", timeout=15)
        imap.login(self.user, self.password)
        imap.select("INBOX", readonly=True)  # 읽기 전용: 목록을 봐도 '읽음' 표시가 바뀌지 않음
        return imap

    @staticmethod
    def _date(value: str | None) -> str:
        if not value:
            return ""
        try:
            return parsedate_to_datetime(value).isoformat()
        except (TypeError, ValueError):
            return ""

    def list_mails(self, page: int) -> MailPage:
        imap = self._open_inbox()
        try:
            _, data = imap.uid("SEARCH", "ALL")
            uids = data[0].split()[::-1]  # 최신 메일이 먼저
            chunk = uids[(page - 1) * PAGE_SIZE : page * PAGE_SIZE]
            mails: dict[bytes, MailSummary] = {}
            if chunk:
                _, fetched = imap.uid("FETCH", b",".join(chunk), "(BODY.PEEK[HEADER.FIELDS (FROM SUBJECT DATE)])")
                for part in fetched:
                    if not isinstance(part, tuple):
                        continue
                    found = UID_PATTERN.search(part[0])
                    if not found:
                        continue
                    header = message_from_bytes(part[1], policy=policy.default)
                    mails[found.group(1)] = MailSummary(
                        uid=found.group(1).decode(),
                        sender=str(header["from"] or ""),
                        subject=str(header["subject"] or "(제목 없음)"),
                        date=self._date(header["date"]),
                    )
            return MailPage(
                page=page,
                page_size=PAGE_SIZE,
                total=len(uids),
                mails=[mails[uid] for uid in chunk if uid in mails],
            )
        finally:
            imap.logout()

    def get_mail(self, uid: str) -> MailDetail:
        imap = self._open_inbox()
        try:
            _, fetched = imap.uid("FETCH", uid, "(BODY.PEEK[])")
            raw = next((part[1] for part in fetched if isinstance(part, tuple)), None)
        finally:
            imap.logout()
        if raw is None:
            raise LookupError("메일을 찾을 수 없습니다.")

        message = message_from_bytes(raw, policy=policy.default)
        body = message.get_body(preferencelist=("plain", "html"))
        content = ""
        if body is not None:
            content = body.get_content()
            if body.get_content_type() == "text/html":
                # 화면에는 HTML을 그리지 않고 글자만 보여 준다 (스크립트 실행 방지)
                content = re.sub(r"\n\s*\n+", "\n\n", html.unescape(TAG_PATTERN.sub("", content))).strip()
        return MailDetail(
            uid=uid,
            sender=str(message["from"] or ""),
            to=str(message["to"] or ""),
            subject=str(message["subject"] or "(제목 없음)"),
            date=self._date(message["date"]),
            content=content,
            attachments=[part.get_filename() or "이름 없는 파일" for part in message.iter_attachments()],
        )

    def send_mail(self, draft: MailDraft) -> None:
        message = EmailMessage()
        message["Subject"] = draft.subject
        message["From"] = self.user
        message["To"] = draft.to
        message.set_content(draft.content)
        with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=15) as smtp:
            smtp.login(self.user, self.password)
            smtp.send_message(message)
