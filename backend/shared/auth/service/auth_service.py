import base64
import hashlib
import os
import secrets
from urllib.parse import urlencode

import httpx
from fastapi import HTTPException

from backend.facade.auth.model.auth_model import AuthModel


# Supabase Auth와 통신하고 필요한 필드만 골라 돌려준다. 쿠키 처리는 컨트롤러가 맡는다
class AuthService:
    def __init__(self):
        pass

    async def request(self, method: str, path: str, *, token: str | None = None, body: dict | None = None) -> httpx.Response:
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

    @staticmethod
    def session_token(session: dict) -> dict:
        return {"access_token": session["access_token"], "expires_in": session["expires_in"]}

    async def login(self, data: AuthModel) -> dict:
        result = await self.request("POST", "token?grant_type=password", body=data.model_dump())
        if not result.is_success:
            raise HTTPException(401, "이메일 또는 비밀번호를 확인하세요.")
        session = result.json()
        return {"email": session["user"]["email"], **self.session_token(session)}

    async def current_user(self, token: str) -> dict:
        result = await self.request("GET", "user", token=token)
        if not result.is_success:
            raise HTTPException(401, "다시 로그인해 주세요.")
        return result.json()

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
