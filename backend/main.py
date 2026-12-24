import base64
import binascii
import mimetypes
import os
import re
import smtplib
import time
from email.message import EmailMessage
from pathlib import Path

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from hub.orchestrator.adapter.inbound.api.orchestrator_router import router as orchestrator_router
from shared.auth.controller.auth_controller import FRONTEND_ORIGINS, require_frontend, require_owner, require_workspace_member
from shared.auth.controller.auth_controller import router as auth_router
from spokes.launcher.feature.adapter.inbound.api.v1.router.feature_router import router as feature_router
from spokes.launcher.lounge.adapter.inbound.api.v1.router.game_lab_router import router as game_lab_router
from spokes.launcher.lounge.adapter.inbound.api.v1.router.lounge_router import router as lounge_router
from spokes.launcher.lounge.adapter.inbound.api.v1.router.workspace_router import router as workspace_router
from spokes.admin.mail.adapter.inbound.api.v1.router.mail_router import router as mail_router
from spokes.workspace.seoul.adapter.inbound.api.v1.router.cctv_router import router as cctv_router
from spokes.workspace.seoul.adapter.inbound.api.v1.router.crime_router import router as crime_router
from spokes.workspace.seoul.adapter.inbound.api.v1.router.map_router import router as seoul_map_router
from spokes.workspace.seoul.adapter.inbound.api.v1.router.population_router import router as population_router
from spokes.workspace.seoul.adapter.inbound.api.v1.router.seoul_router import router as seoul_router
from spokes.workspace.titanic.adapter.inbound.api.v1.router.titanic_router import router as titanic_router

load_dotenv(Path(__file__).with_name(".env"))

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=FRONTEND_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)
app.include_router(auth_router)
app.include_router(titanic_router)
app.include_router(feature_router)
app.include_router(cctv_router)
app.include_router(crime_router)
app.include_router(population_router)
app.include_router(seoul_map_router)
app.include_router(seoul_router)


class Question(BaseModel):
    question: str


class Attachment(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    data: str  # base64로 인코딩한 파일 내용


class ContactMessage(BaseModel):
    reply_to: str = Field(max_length=254, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    content: str = Field(min_length=1, max_length=5000)
    attachments: list[Attachment] = Field(default=[], max_length=3)


# 메일 첨부로 받는 확장자와 크기 (프론트 안내 문구와 맞춘다)
ATTACHMENT_TYPES = {
    ".png", ".jpg", ".jpeg", ".gif", ".webp",
    ".pdf", ".txt", ".doc", ".docx", ".hwp", ".hwpx",
}
MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024

# 로그인 없이 쓰는 메일 보내기를 남용하지 못하게 IP마다 10분에 5번까지만 허용
CONTACT_LIMIT, CONTACT_WINDOW = 5, 600
contact_log: dict[str, list[float]] = {}


# 관리자 메일함(/admin/mail API: 목록·본문·보내기·주소록)은 주인(Supabase users.is_owner)만, 팀원(is_admin)은 403
app.include_router(mail_router, dependencies=[Depends(require_owner)])
# 라운지·게임 개발실: 주인만 / 작업장: 우리 팀(3팀)만. 그 외는 403
app.include_router(lounge_router, dependencies=[Depends(require_owner)])
app.include_router(game_lab_router, dependencies=[Depends(require_owner)])
app.include_router(orchestrator_router, dependencies=[Depends(require_owner)])
app.include_router(workspace_router, dependencies=[Depends(require_workspace_member)])


# 홈 화면 메일 보내기: 받는 사람은 항상 SMTP_USER(운영자 본인) 메일함. 방문자 주소는 회신용(Reply-To)으로만 쓴다
@app.post("/contact", dependencies=[Depends(require_frontend)])
def contact(data: ContactMessage, request: Request):
    user = os.getenv("SMTP_USER")
    password = os.getenv("SMTP_APP_PASSWORD")
    if not user or not password:
        raise HTTPException(503, "메일 설정이 아직 되어 있지 않습니다.")

    ip = request.client.host if request.client else "unknown"
    now = time.time()
    recent = [t for t in contact_log.get(ip, []) if now - t < CONTACT_WINDOW]
    if len(recent) >= CONTACT_LIMIT:
        raise HTTPException(429, "잠시 후 다시 시도해 주세요.")

    message = EmailMessage()
    message["Subject"] = f"[Solaude] {data.reply_to} 님이 보낸 메일"
    message["From"] = user
    message["To"] = user
    message["Reply-To"] = data.reply_to
    message.set_content(f"회신받을 이메일: {data.reply_to}\n\n{data.content}")

    for file in data.attachments:
        name = Path(file.name).name
        if Path(name).suffix.lower() not in ATTACHMENT_TYPES:
            raise HTTPException(400, f"첨부할 수 없는 파일 형식입니다: {name}")
        try:
            content = base64.b64decode(file.data, validate=True)
        except binascii.Error as error:
            raise HTTPException(400, f"첨부파일을 읽을 수 없습니다: {name}") from error
        if len(content) > MAX_ATTACHMENT_BYTES:
            raise HTTPException(400, f"첨부파일은 하나에 5MB까지 보낼 수 있습니다: {name}")
        maintype, _, subtype = (mimetypes.guess_type(name)[0] or "application/octet-stream").partition("/")
        message.add_attachment(content, maintype=maintype, subtype=subtype, filename=name)

    try:
        with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=15) as smtp:
            smtp.login(user, password)
            smtp.send_message(message)
    except (smtplib.SMTPException, OSError) as error:
        raise HTTPException(502, "메일을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.") from error

    contact_log[ip] = recent + [now]
    return {"ok": True}