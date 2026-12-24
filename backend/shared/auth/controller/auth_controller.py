from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response
from fastapi.responses import RedirectResponse

from shared.auth.model.auth_model import AuthModel, CodeRequest, CodeVerifyRequest, MeResponse, PasswordRequest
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


# 메일함(/admin/mail)·라운지(/lounge) 전용: Supabase users.is_owner가 true인 계정만 통과한다
async def require_owner(request: Request, naebiseo_access: str | None = Cookie(default=None)):
    if request.method != "GET":
        require_frontend(request)
    user = await current_user(naebiseo_access)
    if not (await auth_service.roles(user.get("email"), naebiseo_access))["is_owner"]:
        raise HTTPException(403, "주인 계정만 사용할 수 있습니다.")
    return user


# 작업장(/workspace) 전용: 우리 팀(WORKSPACE_TEAM) 계정만 통과한다
async def require_workspace_member(request: Request, naebiseo_access: str | None = Cookie(default=None)):
    if request.method != "GET":
        require_frontend(request)
    user = await current_user(naebiseo_access)
    if not (await auth_service.roles(user.get("email"), naebiseo_access))["is_workspace_member"]:
        raise HTTPException(403, "우리 팀만 사용할 수 있습니다.")
    return user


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


# 회원가입·첫 로그인·비밀번호 찾기 1단계: 이메일로 인증코드를 보낸다
@router.post("/auth/code", dependencies=[Depends(require_frontend)])
async def send_code(data: CodeRequest):
    await auth_service.send_code(data.email)
    return {"ok": True}


# 2단계: 인증코드가 맞으면 로그인 쿠키를 심는다. 이어서 화면이 비밀번호 설정(/password)으로 보낸다
@router.post("/auth/code/verify", dependencies=[Depends(require_frontend)])
async def verify_code(data: CodeVerifyRequest, request: Request, response: Response):
    session = await auth_service.verify_code(data.email, data.code)
    set_session_cookie(response, session, is_https(request))
    return {"email": session["email"]}


# 비밀번호 설정·변경: 로그인한 본인 것만 바꾼다
@router.post("/auth/password", dependencies=[Depends(require_frontend)])
async def change_password(data: PasswordRequest, naebiseo_access: str | None = Cookie(default=None)):
    if not naebiseo_access:
        raise HTTPException(401, "로그인해 주세요.")
    await auth_service.change_password(data, naebiseo_access)
    return {"ok": True}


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
    # 로그인 화면이 권한에 맞는 곳으로 보낸다: 주인은 /lounge, 우리 팀은 /workspace, 나머지는 홈
    response.headers["location"] = f"{origin}/login"
    set_session_cookie(response, session, secure)
    return response


@router.get("/me", response_model=MeResponse)
async def me(naebiseo_access: str | None = Cookie(default=None)):
    # 비로그인(쿠키 없음·만료)은 오류가 아니라 정상 상태라 401 대신 200 {"email": null}로 알린다
    # 권한 값은 화면 표시용이다. 메일·라운지는 require_owner, 작업장은 require_workspace_member가 서버에서 따로 막는다
    if not naebiseo_access:
        return MeResponse(email=None, is_admin=False, is_owner=False, is_workspace_member=False)
    try:
        user = await auth_service.current_user(naebiseo_access)
    except HTTPException as error:
        if error.status_code != 401:
            raise
        return MeResponse(email=None, is_admin=False, is_owner=False, is_workspace_member=False)
    email = user["email"]
    roles = await auth_service.roles(email, naebiseo_access)
    if roles["is_workspace_member"]:
        await auth_service.enter_workspace(naebiseo_access)
    return MeResponse(
        email=email, needs_current_password=auth_service.needs_current_password(naebiseo_access), **roles,
    )


@router.post("/logout", dependencies=[Depends(require_frontend)])
async def logout(request: Request, response: Response, naebiseo_access: str | None = Cookie(default=None)):
    if naebiseo_access:
        await auth_service.leave_workspace(naebiseo_access)
        await auth_service.logout(naebiseo_access)
    response.delete_cookie(COOKIE, httponly=True, samesite="lax", secure=is_https(request))
    return {"ok": True}
