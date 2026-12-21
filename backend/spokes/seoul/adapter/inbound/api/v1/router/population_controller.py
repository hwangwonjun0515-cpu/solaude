from fastapi import APIRouter

from ......domain.model.population_model import PopulationModel
from ......app.service.population_service import PopulationService

router = APIRouter()

@router.get("/population", response_model=PopulationModel)
async def get_population():
    # 조회는 서비스가 하고, 라우터는 그대로 반환만 한다
    return PopulationService().fetch_initial_data()

if __name__ == "__main__":
    # 이 라우터만 임시 앱에 연결해 단독 실행 (본 서버 8080과 겹치지 않게 8081)
    # 실행: backend 폴더에서 python -m seoul.controller.population_controller
    import uvicorn
    from fastapi import FastAPI

    app = FastAPI()
    app.include_router(router)
    uvicorn.run(app, host="127.0.0.1", port=8081)
