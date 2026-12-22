from fastapi import APIRouter

from ......use_cases.dtos.seoul_dto import DistrictPopulationResponse
from ......use_cases.interactors.population_interactor import PopulationInteractor
from .....outbound.repository.population_repository import PopulationRepository

router = APIRouter()

@router.get("/population", response_model=list[DistrictPopulationResponse])
async def get_population():
    # 구별 2025년 인구 수: 조회는 interactor가 하고, 라우터는 그대로 반환만 한다
    return PopulationInteractor(PopulationRepository()).fetch_district_population()

if __name__ == "__main__":
    # 이 라우터만 임시 앱에 연결해 단독 실행 (본 서버 8080과 겹치지 않게 8081)
    # 실행: 저장소 폴더에서 python -m backend.spokes.workspace.seoul.adapter.inbound.api.v1.router.population_router
    import uvicorn
    from fastapi import FastAPI

    app = FastAPI()
    app.include_router(router)
    uvicorn.run(app, host="127.0.0.1", port=8081)
