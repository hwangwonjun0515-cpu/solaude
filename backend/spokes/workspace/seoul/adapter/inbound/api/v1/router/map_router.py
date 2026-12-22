from fastapi import APIRouter, HTTPException

from ......use_cases.dtos.seoul_dto import DistrictMap
from ......use_cases.interactors.map_interactor import MapInteractor
from .....outbound.repository.file_seoul_map_repository import FileSeoulMapRepository

router = APIRouter(prefix="/seoul")
map_interactor = MapInteractor(FileSeoulMapRepository())


@router.get("/map")
def get_map() -> list[DistrictMap]:
    # 구별 지표·5분위·경계: 계산은 서비스가 하고, 라우터는 그대로 반환만 한다
    try:
        return map_interactor.district_maps()
    except (OSError, KeyError, ValueError) as error:
        raise HTTPException(status_code=500, detail="서울 지도 데이터를 읽을 수 없습니다.") from error


if __name__ == "__main__":
    # 이 라우터만 임시 앱에 연결해 단독 실행 (본 서버 8080과 겹치지 않게 8081)
    # 실행: 저장소 폴더에서 python -m backend.spokes.workspace.seoul.adapter.inbound.api.v1.router.map_router
    import uvicorn
    from fastapi import FastAPI

    app = FastAPI()
    app.include_router(router)
    uvicorn.run(app, host="127.0.0.1", port=8081)
