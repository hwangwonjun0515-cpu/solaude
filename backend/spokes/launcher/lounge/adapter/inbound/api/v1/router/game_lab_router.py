from fastapi import APIRouter, Cookie, Depends, HTTPException

from ......use_cases.dtos.game_lab_dto import GameLabRoutine, GameLabRoutineRequest
from ......use_cases.interactors.game_lab_interactor import GameLabInteractor
from ......use_cases.ports.game_lab_repository_port import GameLabError
from .....outbound.repository.supabase_game_lab_repository import SupabaseGameLabRepository

# 주인 확인은 main.py에서 라우터를 등록할 때 붙인다
router = APIRouter(prefix="/game-lab")


async def interactor(naebiseo_access: str = Cookie()):
    try:
        yield GameLabInteractor(SupabaseGameLabRepository(naebiseo_access))
    except GameLabError as error:
        raise HTTPException(502, str(error)) from error


@router.get("/routine", response_model=GameLabRoutine)
async def get_routine(game_lab: GameLabInteractor = Depends(interactor)):
    return await game_lab.get_routine()


@router.post("/routine", response_model=GameLabRoutine)
async def save_routine(data: GameLabRoutineRequest, game_lab: GameLabInteractor = Depends(interactor)):
    return await game_lab.save_routine(data.content)
