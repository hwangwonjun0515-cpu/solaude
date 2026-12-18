import base64
import binascii
import hashlib
import mimetypes
import os
import re
import secrets
import smtplib
import time
from email.message import EmailMessage
from pathlib import Path
from urllib.parse import urlencode

import httpx
from dotenv import load_dotenv
from fastapi import Cookie, Depends, FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, Field

from feature.controller.feature_controller import router as feature_router
from mail.controller.mail_controller import router as mail_router
from seoul.controller.cctv_controller import router as cctv_router
from seoul.controller.crime_controller import router as crime_router
from seoul.controller.map_controller import router as seoul_map_router
from seoul.controller.seoul_controller import router as seoul_router
from titanic.controller.titianic_controller import router as titanic_router

load_dotenv(Path(__file__).with_name(".env"))

app = FastAPI()
FRONTEND_ORIGINS = ["http://127.0.0.1:3000", "http://localhost:3000", "https://solaude.com", "https://www.solaude.com"]
COOKIE = "naebiseo_access"
PKCE_COOKIE = "naebiseo_pkce"  # 구글 로그인 중에만 잠깐 쓰는 일회용 확인 값
app.add_middleware(
    CORSMiddleware,
    allow_origins=FRONTEND_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)
app.include_router(titanic_router)
app.include_router(feature_router)
app.include_router(cctv_router)
app.include_router(crime_router)
app.include_router(seoul_map_router)
app.include_router(seoul_router)

CAPITALS = {
    "한국": "서울",
    "대한민국": "서울",
    "미국": "워싱턴 D.C.",
    "일본": "도쿄",
    "중국": "베이징",
}

PLANETS = {
    "수성": "1번째",
    "금성": "2번째",
    "지구": "3번째",
    "화성": "4번째",
    "목성": "5번째",
    "토성": "6번째",
    "천왕성": "7번째",
    "해왕성": "8번째",
}

CURRENCIES = {
    "한국": "원",
    "미국": "달러",
    "일본": "엔",
    "중국": "위안",
    "영국": "파운드",
}

# 수도와 화폐 질문에 공통으로 쓰는 질문 끝맺음
QUESTION_END = (
    r"(?:\s*[는은가])?\s*"
    r"(?:어딘가|어디(?:야|예요|인가|인가요|입니까|인지\s*알려\s*줘)?|"
    r"뭔가|뭐(?:야|예요|죠|인가요)?|무엇(?:인가|인가요|입니까)?|알려\s*줘)?"
    r"\s*[?!.]*"
)

CAPITAL_QUESTION = re.compile(
    r"(대한민국|한국|미국|일본|중국)(?:\s*의)?\s*수도" + QUESTION_END
)

PLANET_QUESTION = re.compile(
    r"(수성|금성|지구|화성|목성|토성|천왕성|해왕성)(?:\s*[는은])?\s*"
    r"(?:몇\s*번째(?:\s*행성)?(?:\s*(?:야|예요|인가|인가요|입니까))?|"
    r"어디(?:야|예요|인가요|입니까|인지\s*알려\s*줘)?|"
    r"뭐(?:야|예요|죠)?|알려\s*줘)?\s*[?!.]*"
)

CURRENCY_QUESTION = re.compile(
    r"(대한민국|한국|미국|일본|중국|영국)(?:\s*의)?\s*(?:화폐\s*단위|화폐|통화)"
    + QUESTION_END
)


class Credentials(BaseModel):
    email: str
    password: str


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


def require_frontend(request: Request):
    if request.headers.get("origin") not in FRONTEND_ORIGINS:
        raise HTTPException(403, "허용되지 않은 요청입니다.")


async def auth_request(method: str, path: str, *, token=None, body=None):
    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_PUBLISHABLE_KEY")
    if not url or not key:
        raise HTTPException(503, "백엔드의 Supabase 환경 변수를 확인하세요.")

    headers = {"apikey": key}
    if token:
        headers["Authorization"] = f"Bearer {token}"

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            result = await client.request(
                method, f"{url.rstrip('/')}/auth/v1/{path}",
                headers=headers, json=body,
            )
    except httpx.RequestError as error:
        raise HTTPException(502, "인증 서버에 연결할 수 없습니다.") from error
    if result.status_code == 429:
        raise HTTPException(429, "잠시 후 다시 시도해 주세요.")
    if result.status_code >= 500:
        raise HTTPException(502, "인증 서버 오류입니다.")
    return result


async def current_user(naebiseo_access: str | None = Cookie(default=None)):
    if not naebiseo_access:
        raise HTTPException(401, "로그인해 주세요.")
    result = await auth_request("GET", "user", token=naebiseo_access)
    if not result.is_success:
        raise HTTPException(401, "다시 로그인해 주세요.")
    return result.json()


@app.post("/login", dependencies=[Depends(require_frontend)])
async def login(data: Credentials, response: Response):
    result = await auth_request(
        "POST", "token?grant_type=password", body=data.model_dump()
    )
    if not result.is_success:
        raise HTTPException(401, "이메일 또는 비밀번호를 확인하세요.")
    session = result.json()
    response.set_cookie(
        COOKIE, session["access_token"], httponly=True, samesite="lax",
        max_age=session["expires_in"],
    )
    return {"email": session["user"]["email"]}


def frontend_origin(request: Request) -> str:
    # 브라우저는 프론트의 /api/... 를 거쳐 들어오므로, Next가 붙여 준 원래 주소로 되돌려 보낸다
    host = request.headers.get("x-forwarded-host", "").split(",")[0].strip()
    proto = request.headers.get("x-forwarded-proto", "http").split(",")[0].strip()
    origin = f"{proto}://{host}"
    if origin not in FRONTEND_ORIGINS:
        raise HTTPException(400, "프론트엔드 주소를 통해 접속하세요.")
    return origin


# 구글 로그인 1단계: PKCE 확인 값을 쿠키에 두고 Supabase의 구글 로그인 화면으로 보낸다
@app.get("/auth/google")
def google_login(request: Request):
    url = os.getenv("SUPABASE_URL")
    if not url:
        raise HTTPException(503, "백엔드의 Supabase 환경 변수를 확인하세요.")
    origin = frontend_origin(request)

    verifier = secrets.token_urlsafe(64)
    challenge = base64.urlsafe_b64encode(
        hashlib.sha256(verifier.encode()).digest()
    ).rstrip(b"=").decode()
    query = urlencode({
        "provider": "google",
        "redirect_to": f"{origin}/api/auth/google/callback",
        "code_challenge": challenge,
        "code_challenge_method": "s256",
    })
    response = RedirectResponse(f"{url.rstrip('/')}/auth/v1/authorize?{query}", 302)
    response.set_cookie(PKCE_COOKIE, verifier, httponly=True, samesite="lax", max_age=600)
    return response


# 구글 로그인 2단계: Supabase가 돌려준 code를 세션으로 바꾸고, 이메일 로그인과 같은 쿠키를 심는다
@app.get("/auth/google/callback")
async def google_callback(
    request: Request,
    code: str | None = None,
    naebiseo_pkce: str | None = Cookie(default=None),
):
    origin = frontend_origin(request)
    response = RedirectResponse(f"{origin}/login?error=google", 302)
    response.delete_cookie(PKCE_COOKIE, httponly=True, samesite="lax")
    if not code or not naebiseo_pkce:
        return response

    try:
        result = await auth_request(
            "POST", "token?grant_type=pkce",
            body={"auth_code": code, "code_verifier": naebiseo_pkce},
        )
    except HTTPException:
        return response
    if not result.is_success:
        return response

    session = result.json()
    response.headers["location"] = f"{origin}/admin"
    response.set_cookie(
        COOKIE, session["access_token"], httponly=True, samesite="lax",
        max_age=session["expires_in"],
    )
    return response


@app.get("/me")
async def me(user=Depends(current_user)):
    return {"email": user["email"]}


# 관리자 메일함은 운영자 계정만: ADMIN_EMAILS(쉼표 구분)가 없으면 SMTP_USER를 관리자로 본다
async def require_admin(request: Request, user=Depends(current_user)):
    if request.method != "GET":
        require_frontend(request)
    admins = os.getenv("ADMIN_EMAILS") or os.getenv("SMTP_USER") or ""
    if user.get("email", "").lower() not in {email.strip().lower() for email in admins.split(",") if email.strip()}:
        raise HTTPException(403, "관리자만 사용할 수 있습니다.")
    return user


app.include_router(mail_router, dependencies=[Depends(require_admin)])


@app.post("/logout", dependencies=[Depends(require_frontend)])
async def logout(response: Response, naebiseo_access: str | None = Cookie(default=None)):
    if naebiseo_access:
        result = await auth_request("POST", "logout?scope=local", token=naebiseo_access)
        if not result.is_success and result.status_code not in (401, 403):
            raise HTTPException(502, "로그아웃에 실패했습니다. 다시 시도하세요.")
    response.delete_cookie(COOKIE, httponly=True, samesite="lax")
    return {"ok": True}


def rule_answer(question: str) -> str:
    question = question.strip()

    match = CAPITAL_QUESTION.fullmatch(question)
    if match:
        country = match.group(1)
        return f"{CAPITALS[country]}입니다."

    match = PLANET_QUESTION.fullmatch(question)
    if match:
        planet = match.group(1)
        return f"태양에서 {PLANETS[planet]} 행성입니다."

    match = CURRENCY_QUESTION.fullmatch(question)
    if match:
        country = match.group(1)
        if country == "대한민국":
            country = "한국"
        return f"{CURRENCIES[country]}입니다."

    return "해당 정보가 없습니다."


@app.post("/chat", dependencies=[Depends(require_frontend), Depends(current_user)])
def chat(data: Question):
    return {"answer": rule_answer(data.question)}


# 홈 화면 검색: 로그인 없이 /chat과 같은 규칙으로 답한다
@app.post("/search", dependencies=[Depends(require_frontend)])
def search(data: Question):
    return {"answer": rule_answer(data.question)}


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