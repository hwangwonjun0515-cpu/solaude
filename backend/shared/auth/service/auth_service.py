import base64
import hashlib
import json
import logging
import os
import secrets
from urllib.parse import urlencode

import httpx
from fastapi import HTTPException

from shared.auth.model.auth_model import AuthModel, PasswordRequest


logger = logging.getLogger("uvicorn.error")

WORKSPACE_TEAM = "3팀"  # 작업장을 쓰는 우리 팀 (Supabase users.team)


# Supabase Auth와 통신하고 필요한 필드만 골라 돌려준다. 쿠키 처리는 컨트롤러가 맡는다
class AuthService:
    def __init__(self):
        pass

    # base: Supabase Auth는 auth/v1, 테이블 조회(PostgREST)는 rest/v1, 파일은 storage/v1 (content는 올릴 파일 내용)
    async def request(
        self, method: str, path: str, *, token: str | None = None, body: dict | None = None, base: str = "auth/v1",
        content: bytes | None = None,
    ) -> httpx.Response:
        url = os.getenv("SUPABASE_URL")
        key = os.getenv("SUPABASE_PUBLISHABLE_KEY")
        if not url or not key:
            raise HTTPException(503, "백엔드의 Supabase 환경 변수를 확인하세요.")

        headers = {"apikey": key}
        if token:
            headers["Authorization"] = f"Bearer {token}"
        if content is not None:
            headers["Content-Type"] = "application/octet-stream"

        try:
            async with httpx.AsyncClient(timeout=10 if content is None else 30) as client:
                result = await client.request(
                    method, f"{url.rstrip('/')}/{base}/{path}",
                    headers=headers, json=body, content=content,
                )
        except httpx.RequestError as error:
            raise HTTPException(502, "인증 서버에 연결할 수 없습니다.") from error
        if result.status_code == 429:
            raise HTTPException(429, "잠시 후 다시 시도해 주세요.")
        if result.status_code >= 500:
            raise HTTPException(502, "인증 서버 오류입니다.")
        return result

    @staticmethod
    def session_token(session: dict) -> dict:
        return {"access_token": session["access_token"], "expires_in": session["expires_in"]}

    async def login(self, data: AuthModel) -> dict:
        result = await self.request("POST", "token?grant_type=password", body=data.model_dump())
        if not result.is_success:
            raise HTTPException(401, "이메일 또는 비밀번호를 확인하세요.")
        session = result.json()
        return {"email": session["user"]["email"], **self.session_token(session)}

    # 회원가입·첫 로그인·비밀번호 찾기 공통: 메일로 인증코드를 보낸다. 처음 보는 이메일이면 미확인 계정이 만들어진다
    # 가입된 이메일인지는 응답으로 알려 주지 않는다
    async def send_code(self, email: str) -> None:
        result = await self.request("POST", "otp", body={"email": email.strip().lower(), "create_user": True})
        if not result.is_success:
            logger.warning("인증코드 발송 실패: HTTP %s %s", result.status_code, self.error_code(result))
            raise HTTPException(400, "인증코드를 보내지 못했습니다. 이메일 주소를 확인해 주세요.")

    # 코드가 맞아야 이메일이 확인되고 세션이 생긴다
    async def verify_code(self, email: str, code: str) -> dict:
        result = await self.request(
            "POST", "verify", body={"type": "email", "email": email.strip().lower(), "token": code},
        )
        if not result.is_success:
            raise HTTPException(400, "인증코드가 맞지 않거나 만료되었습니다.")
        session = result.json()
        return {"email": session["user"]["email"], **self.session_token(session)}

    async def change_password(self, data: PasswordRequest, token: str) -> None:
        user = await self.current_user(token)
        if self.needs_current_password(token):
            if not data.current_password:
                raise HTTPException(400, "현재 비밀번호를 입력해 주세요.")
            check = await self.request(
                "POST", "token?grant_type=password",
                body={"email": user["email"], "password": data.current_password},
            )
            if not check.is_success:
                raise HTTPException(400, "현재 비밀번호가 맞지 않습니다.")

        body = {"password": data.new_password}
        if data.current_password:
            body["current_password"] = data.current_password
        result = await self.request("PUT", "user", token=token, body=body)
        if not result.is_success:
            code = self.error_code(result)
            if code == "same_password":
                raise HTTPException(400, "지금 쓰는 비밀번호와 다른 비밀번호를 입력해 주세요.")
            if code == "weak_password":
                raise HTTPException(400, "너무 쉬운 비밀번호입니다. 더 복잡하게 만들어 주세요.")
            logger.warning("비밀번호 변경 실패: HTTP %s %s", result.status_code, code)
            raise HTTPException(400, "비밀번호를 바꾸지 못했습니다. 다시 로그인한 뒤 시도해 주세요.")

    # 비밀번호로 로그인한 세션이면 True. 인증코드·구글로 로그인했으면 이미 본인 확인을 했고 비밀번호가 없을 수도 있어 False
    # 토큰의 amr(로그인 방법)을 읽는다. 서명은 current_user에서 Supabase가 확인한 토큰만 넘긴다
    @staticmethod
    def needs_current_password(token: str) -> bool:
        payload = token.split(".")[1]
        claims = json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)))
        methods = {entry.get("method") for entry in claims.get("amr") or []}
        return not methods & {"otp", "oauth"}

    @staticmethod
    def error_code(result: httpx.Response) -> str | None:
        try:
            return result.json().get("error_code")
        except ValueError:
            return None

    async def current_user(self, token: str) -> dict:
        result = await self.request("GET", "user", token=token)
        if not result.is_success:
            raise HTTPException(401, "다시 로그인해 주세요.")
        return result.json()

    # 권한: public.users에서 로그인한 사람의 is_admin(관리자 화면)·is_owner(메일함·라운지)·team(작업장)을 본인 토큰으로 읽는다
    # 관리자는 RLS 정책상 회원 전체 행을 받으므로, 반드시 로그인한 이메일과 같은 행만 골라 판단한다
    # 테이블에 없는 계정은 모두 False. 주인은 관리자 화면을 거쳐 메일함에 가므로 관리자에도 포함한다
    async def roles(self, email: str | None, token: str) -> dict[str, bool]:
        result = await self.request("GET", "users?select=email,is_admin,is_owner,team", token=token, base="rest/v1")
        if not result.is_success:
            raise HTTPException(502, "관리자 정보를 확인하지 못했습니다.")
        login_email = (email or "").strip().lower()
        rows = [row for row in result.json() if login_email and (row.get("email") or "").strip().lower() == login_email]
        is_owner = any(row.get("is_owner") is True for row in rows)
        return {
            "is_admin": is_owner or any(row.get("is_admin") is True for row in rows),
            "is_owner": is_owner,
            "is_workspace_member": any(row.get("team") == WORKSPACE_TEAM for row in rows),
        }

    # 작업장 아바타: 로그인하면 나타나고 로그아웃하면 나간다 (로그인 유지 시간이 지나도 사라진다)
    # 표시용이라 실패해도 로그인·로그아웃은 막지 않고 로그만 남긴다
    async def enter_workspace(self, token: str):
        await self.update_presence("workspace_enter", token)

    async def leave_workspace(self, token: str):
        await self.update_presence("workspace_leave", token)

    async def update_presence(self, function: str, token: str):
        try:
            result = await self.request("POST", f"rpc/{function}", token=token, body={}, base="rest/v1")
        except HTTPException as error:
            logger.warning("%s 실패: %s", function, error.detail)
            return
        if not result.is_success:
            logger.warning("%s 실패: HTTP %s", function, result.status_code)

    # 구글 로그인 1단계: Supabase 구글 로그인 주소와 PKCE 확인 값(verifier)을 만든다
    def google_authorize(self, origin: str) -> tuple[str, str]:
        url = os.getenv("SUPABASE_URL")
        if not url:
            raise HTTPException(503, "백엔드의 Supabase 환경 변수를 확인하세요.")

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
        return f"{url.rstrip('/')}/auth/v1/authorize?{query}", verifier

    # 구글 로그인 2단계: code를 세션으로 바꾼다. 실패하면 None (컨트롤러가 로그인 화면으로 돌려보낸다)
    async def google_session(self, code: str, verifier: str) -> dict | None:
        try:
            result = await self.request(
                "POST", "token?grant_type=pkce",
                body={"auth_code": code, "code_verifier": verifier},
            )
        except HTTPException:
            return None
        if not result.is_success:
            return None
        return self.session_token(result.json())

    async def logout(self, token: str) -> None:
        result = await self.request("POST", "logout?scope=local", token=token)
        if not result.is_success and result.status_code not in (401, 403):
            raise HTTPException(502, "로그아웃에 실패했습니다. 다시 시도하세요.")
