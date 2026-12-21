from fastapi import APIRouter, HTTPException

from ......domain.model.allocation_request import AllocationParams
from ......domain.model.allocation_result import AllocationResult
from ......app.service.allocation_service import AllocationService
from ......app.service.seoul_service import SeoulService

router = APIRouter(prefix="/seoul")
allocation_service = AllocationService()
seoul_service = SeoulService()


@router.post("/allocation")
def post_allocation(params: AllocationParams) -> AllocationParams:
    # 설정만 검사해 AllocationRequest 프로퍼티에 담고 그대로 돌려준다
    try:
        request = allocation_service.create_request(params)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    return allocation_service.to_params(request)


@router.post("/optimize")
def post_optimize(params: AllocationParams) -> AllocationResult:
    # 전송 버튼으로 온 설정을 Pydantic으로 검사하고, 검거율 최대 배분 계산은 서비스에 맡긴다
    try:
        return seoul_service.optimize(params)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error


if __name__ == "__main__":
    # 이 라우터만 임시 앱에 연결해 단독 실행 (본 서버 8080과 겹치지 않게 8081)
    # 실행: backend 폴더에서 python -m seoul.controller.seoul_controller
    import uvicorn
    from fastapi import FastAPI

    app = FastAPI()
    app.include_router(router)
    uvicorn.run(app, host="127.0.0.1", port=8081)
