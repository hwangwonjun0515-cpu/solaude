from fastapi import APIRouter

from ......use_cases.dtos.seoul_dto import DistrictCrimeResponse
from ......use_cases.interactors.crime_interactor import CrimeInteractor
from .....outbound.repository.crime_repository import CrimeRepository

router = APIRouter()

@router.get("/crime", response_model=list[DistrictCrimeResponse])
async def get_crime():
    # 구별 2021년 범죄 5종 발생·검거 수: 조회는 서비스가 하고, 라우터는 그대로 반환만 한다
    return CrimeInteractor(CrimeRepository()).fetch_district_crime()

if __name__ == "__main__":
    # 이 라우터만 임시 앱에 연결해 단독 실행 (본 서버 8080과 겹치지 않게 8081)
    # 실행: 저장소 폴더에서 python -m backend.spokes.workspace.seoul.adapter.inbound.api.v1.router.crime_router
    import uvicorn
    from fastapi import FastAPI

    app = FastAPI()
    app.include_router(router)
    uvicorn.run(app, host="127.0.0.1", port=8081)
