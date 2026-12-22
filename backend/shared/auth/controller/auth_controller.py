import os

from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response
from fastapi.responses import RedirectResponse

from shared.auth.model.auth_model import AuthModel, MeResponse
from shared.auth.service.auth_service import AuthService

FRONTEND_ORIGINS = ["http://127.0.0.1:3000", "http://localhost:3000", "https://solaude.com", "https://www.solaude.com"]
COOKIE = "naebiseo_access"
PKCE_COOKIE = "naebiseo_pkce"  # 구글 로그인 중에만 잠깐 쓰는 일회용 확인 값

router = APIRouter()
auth_service = AuthService()


def require_frontend(request: Request):
    if request.headers.get("origin") not in FRONTEND_ORIGINS:
        raise HTTPException(403, "허용되지 않은 요청입니다.")


async def current_user(naebiseo_access: str | None = Cookie(default=None)):
    if not naebiseo_access:
        raise HTTPException(401, "로그인해 주세요.")
    return await auth_service.current_user(naebiseo_access)


def email_set(name: str) -> set[str]:
    # 환경 변수의 이메일 목록: 쉼표로 여러 명, 앞뒤 공백과 대소문자는 무시
    return {email.strip().lower() for email in os.getenv(name, "").split(",") if email.strip()}


def is_owner(email: str | None) -> bool:
    # 주인: 메일함(/admin/mail)까지 쓰는 계정. OWNER_EMAILS가 비어 있으면 SMTP_USER(메일 계정 본인)만 주인
    owners = email_set("OWNER_EMAILS") or email_set("SMTP_USER")
    return bool(email) and email.strip().lower() in owners


async def is_admin(email: str | None, token: str) -> bool:
    # 관리자: 관리자 화면에 들어오는 팀원. Supabase public.users의 is_admin이 true인 사람 (팀이 바뀌면 DB만 고친다)
    # 주인은 메일 화면에 가려면 관리자 화면을 거쳐야 하므로 DB와 상관없이 항상 관리자에도 포함한다
    # 이메일 로그인·구글 로그인 모두 Supabase 토큰의 이메일로 자기 행을 찾는다
    if is_owner(email):
        return True
    return await auth_service.is_admin(token)


def frontend_origin(request: Request) -> str:
    # 브라우저는 프론트의 /api/... 를 거쳐 들어오므로, Next가 붙여 준 원래 주소로 되돌려 보낸다
    host = request.headers.get("x-forwarded-host", "").split(",")[0].strip()
    proto = request.headers.get("x-forwarded-proto", "http").split(",")[0].strip()
    origin = f"{proto}://{host}"
    if origin not in FRONTEND_ORIGINS:
        raise HTTPException(400, "프론트엔드 주소를 통해 접속하세요.")
    return origin


def is_https(request: Request) -> bool:
    # 배포에서는 Vercel·Next가 원래 접속 방식을 x-forwarded-proto로 알려 준다 ("https,http"처럼 여러 개면 첫 번째가 브라우저 쪽)
    # https일 때만 쿠키에 Secure를 붙여, 로컬 http 개발 로그인은 그대로 되게 한다
    proto = request.headers.get("x-forwarded-proto", "").split(",")[0].strip().lower()
    return (proto or request.url.scheme) == "https"


def set_session_cookie(response: Response, session: dict, secure: bool):
    response.set_cookie(
        COOKIE, session["access_token"], httponly=True, samesite="lax", secure=secure,
        max_age=session["expires_in"],
    )


@router.post("/login", dependencies=[Depends(require_frontend)])
async def login(data: AuthModel, request: Request, response: Response):
    session = await auth_service.login(data)
    set_session_cookie(response, session, is_https(request))
    return {"email": session["email"]}


# 구글 로그인 1단계: PKCE 확인 값을 쿠키에 두고 Supabase의 구글 로그인 화면으로 보낸다
@router.get("/auth/google")
def google_login(request: Request):
    authorize_url, verifier = auth_service.google_authorize(frontend_origin(request))
    response = RedirectResponse(authorize_url, 302)
    response.set_cookie(PKCE_COOKIE, verifier, httponly=True, samesite="lax", secure=is_https(request), max_age=600)
    return response


# 구글 로그인 2단계: Supabase가 돌려준 code를 세션으로 바꾸고, 이메일 로그인과 같은 쿠키를 심는다
@router.get("/auth/google/callback")
async def google_callback(
    request: Request,
    code: str | None = None,
    naebiseo_pkce: str | None = Cookie(default=None),
):
    origin = frontend_origin(request)
    secure = is_https(request)
    response = RedirectResponse(f"{origin}/login?error=google", 302)
    response.delete_cookie(PKCE_COOKIE, httponly=True, samesite="lax", secure=secure)
    if not code or not naebiseo_pkce:
        return response

    session = await auth_service.google_session(code, naebiseo_pkce)
    if session is None:
        return response
    response.headers["location"] = f"{origin}/admin"
    set_session_cookie(response, session, secure)
    return response


@router.get("/me", response_model=MeResponse)
async def me(naebiseo_access: str | None = Cookie(default=None)):
    # 비로그인(쿠키 없음·만료)은 오류가 아니라 정상 상태라 401 대신 200 {"email": null}로 알린다
    # is_admin·is_owner는 화면 표시용이다. 메일 API는 main.py의 require_owner가 서버에서 따로 막는다
    if not naebiseo_access:
        return MeResponse(email=None, is_admin=False, is_owner=False)
    try:
        user = await auth_service.current_user(naebiseo_access)
    except HTTPException as error:
        if error.status_code != 401:
            raise
        return MeResponse(email=None, is_admin=False, is_owner=False)
    email = user["email"]
    return MeResponse(email=email, is_admin=await is_admin(email, naebiseo_access), is_owner=is_owner(email))


@router.post("/logout", dependencies=[Depends(require_frontend)])
async def logout(request: Request, response: Response, naebiseo_access: str | None = Cookie(default=None)):
    if naebiseo_access:
        await auth_service.logout(naebiseo_access)
    response.delete_cookie(COOKIE, httponly=True, samesite="lax", secure=is_https(request))
    return {"ok": True}
