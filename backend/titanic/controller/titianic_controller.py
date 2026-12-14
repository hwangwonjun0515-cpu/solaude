from fastapi import APIRouter

from titanic.model.titanic_model import TitanicSummary
from titanic.service.titanic_service import TitanicService

router = APIRouter()

@router.get("/titanic", response_model=TitanicSummary)
async def get_titanic():
    # 타이타닉 화면의 통계 카드 데이터: 계산과 키 매핑은 서비스가 하고, 라우터는 그대로 반환만 한다
    return TitanicService().get_stats()

@router.get("/titanic/train", response_model=TitanicSummary)
async def get_train_passenger():
    return None

@router.get("/titanic/test", response_model=TitanicSummary)
async def get_test_passenger():
    return None

@router.get("/titanic/survivors", response_model=TitanicSummary)
async def get_survivors():
    return None

if __name__ == "__main__":
    # 이 라우터만 임시 앱에 연결해 단독 실행 (본 서버 8080과 겹치지 않게 8081)
    import uvicorn
    from fastapi import FastAPI

    app = FastAPI()
    app.include_router(router)
    uvicorn.run(app, host="127.0.0.1", port=8081)
