import imaplib
import smtplib

from fastapi import APIRouter, Cookie, HTTPException, Path, Query

from ......use_cases.dtos.mail_dto import Contact, MailDetail, MailDraft, MailPage
from .....outbound.repository.gmail_mail_repository import GmailMailRepository, MailConfigError
from .....outbound.repository.supabase_mail_repository import ContactLoadError, SupabaseMailRepository

# 관리자 확인(로그인 + 관리자 이메일)은 main.py에서 라우터를 등록할 때 붙인다
router = APIRouter(prefix="/admin/mail")


def mail_service() -> GmailMailRepository:
    try:
        return GmailMailRepository()
    except MailConfigError as error:
        raise HTTPException(503, str(error)) from error


@router.get("", response_model=MailPage)
def list_mails(page: int = Query(default=1, ge=1, le=100000)):
    try:
        return mail_service().list_mails(page)
    except (imaplib.IMAP4.error, OSError) as error:
        raise HTTPException(502, "메일함을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.") from error


# 주소록: users 테이블의 회원 목록. "/{uid}"보다 먼저 등록해야 /contacts가 메일 번호로 잘못 잡히지 않는다
@router.get("/contacts", response_model=list[Contact])
async def list_contacts(naebiseo_access: str = Cookie()):
    try:
        return await SupabaseMailRepository(naebiseo_access).list_contacts()
    except ContactLoadError as error:
        raise HTTPException(502, str(error)) from error


@router.get("/{uid}", response_model=MailDetail)
def get_mail(uid: str = Path(pattern=r"^\d{1,12}$")):
    try:
        return mail_service().get_mail(uid)
    except LookupError as error:
        raise HTTPException(404, str(error)) from error
    except (imaplib.IMAP4.error, OSError) as error:
        raise HTTPException(502, "메일을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.") from error


@router.post("/send")
def send_mail(draft: MailDraft):
    try:
        mail_service().send_mail(draft)
    except (smtplib.SMTPException, OSError) as error:
        raise HTTPException(502, "메일을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.") from error
    return {"ok": True}
