from fastapi import APIRouter

from ......domain.model.crime_model import DistrictCrimeResponse
from ......app.service.crime_service import CrimeService

router = APIRouter()

@router.get("/crime", response_model=list[DistrictCrimeResponse])
async def get_crime():
    # 구별 2021년 범죄 5종 발생·검거 수: 조회는 서비스가 하고, 라우터는 그대로 반환만 한다
    return CrimeService().fetch_district_crime()

if __name__ == "__main__":
    # 이 라우터만 임시 앱에 연결해 단독 실행 (본 서버 8080과 겹치지 않게 8081)
    # 실행: backend 폴더에서 python -m seoul.controller.crime_controller
    import uvicorn
    from fastapi import FastAPI

    app = FastAPI()
    app.include_router(router)
    uvicorn.run(app, host="127.0.0.1", port=8081)
