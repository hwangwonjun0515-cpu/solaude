from fastapi import APIRouter, Cookie, HTTPException

from ......use_cases.dtos.lounge_dto import LoungeMember
from ......use_cases.interactors.lounge_interactor import LoungeInteractor
from ......use_cases.ports.lounge_repository_port import MemberLoadError
from .....outbound.repository.supabase_lounge_repository import SupabaseLoungeRepository

# 로그인 확인은 main.py에서 라우터를 등록할 때 붙인다 (관리자가 아니어도 이용 가능)
router = APIRouter(prefix="/lounge")


@router.get("/members", response_model=list[LoungeMember])
async def list_members(naebiseo_access: str = Cookie()):
    try:
        return await LoungeInteractor(SupabaseLoungeRepository(naebiseo_access)).list_members()
    except MemberLoadError as error:
        raise HTTPException(502, str(error)) from error
