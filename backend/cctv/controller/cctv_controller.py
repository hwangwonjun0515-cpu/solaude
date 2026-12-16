from fastapi import APIRouter

from ..model.cctv_model import CctvIncrementRequest, CctvModel
from ..service.cctv_service import CctvService

router = APIRouter()

@router.get("/cctv", response_model=CctvModel)
async def get_cctv():
    # 초기 데이터: 조회는 서비스가 하고, 라우터는 그대로 반환만 한다
    return CctvService().fetch_initial_data()

@router.post("/cctv/increment", response_model=CctvModel)
async def increment_cctv(request: CctvIncrementRequest):
    # 받은 상태의 count를 1 올린다: 계산은 서비스가 한다
    return CctvService().increment(CctvModel(**request.model_dump()))

if __name__ == "__main__":
    # 이 라우터만 임시 앱에 연결해 단독 실행 (본 서버 8080과 겹치지 않게 8081)
    # 실행: backend 폴더에서 python -m cctv.controller.cctv_controller
    import uvicorn
    from fastapi import FastAPI

    app = FastAPI()
    app.include_router(router)
    uvicorn.run(app, host="127.0.0.1", port=8081)
