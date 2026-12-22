from fastapi import APIRouter, HTTPException

from ......use_cases.dtos.seoul_dto import AllocationParams, AllocationResult
from ......use_cases.interactors.allocation_interactor import AllocationInteractor
from ......use_cases.interactors.seoul_interactor import SeoulInteractor
from .....outbound.repository.file_seoul_map_repository import FileSeoulMapRepository

router = APIRouter(prefix="/seoul")
allocation_interactor = AllocationInteractor()
seoul_interactor = SeoulInteractor(FileSeoulMapRepository())


@router.post("/allocation")
def post_allocation(params: AllocationParams) -> AllocationParams:
    # 설정만 검사해 AllocationRequestEntity 프로퍼티에 담고 그대로 돌려준다
    try:
        request = allocation_interactor.create_request(params)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    return allocation_interactor.to_params(request)


@router.post("/optimize")
def post_optimize(params: AllocationParams) -> AllocationResult:
    # 전송 버튼으로 온 설정을 Pydantic으로 검사하고, 검거율 최대 배분 계산은 서비스에 맡긴다
    try:
        return seoul_interactor.optimize(params)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error


if __name__ == "__main__":
    # 이 라우터만 임시 앱에 연결해 단독 실행 (본 서버 8080과 겹치지 않게 8081)
    # 실행: 저장소 폴더에서 python -m backend.spokes.workspace.seoul.adapter.inbound.api.v1.router.seoul_router
    import uvicorn
    from fastapi import FastAPI

    app = FastAPI()
    app.include_router(router)
    uvicorn.run(app, host="127.0.0.1", port=8081)
