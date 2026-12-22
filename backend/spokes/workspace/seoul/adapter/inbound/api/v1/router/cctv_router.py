from fastapi import APIRouter

from ......use_cases.dtos.seoul_dto import DistrictCctvResponse
from ......use_cases.interactors.cctv_interactor import CctvInteractor
from .....outbound.repository.cctv_repository import CctvRepository

router = APIRouter()

@router.get("/cctv", response_model=list[DistrictCctvResponse])
async def get_cctv():
    # 구별 2025년 CCTV 개수: 조회는 서비스가 하고, 라우터는 그대로 반환만 한다
    return CctvInteractor(CctvRepository()).fetch_district_cctv()

if __name__ == "__main__":
    # 이 라우터만 임시 앱에 연결해 단독 실행 (본 서버 8080과 겹치지 않게 8081)
    # 실행: 저장소 폴더에서 python -m backend.spokes.workspace.seoul.adapter.inbound.api.v1.router.cctv_router
    import uvicorn
    from fastapi import FastAPI

    app = FastAPI()
    app.include_router(router)
    uvicorn.run(app, host="127.0.0.1", port=8081)
