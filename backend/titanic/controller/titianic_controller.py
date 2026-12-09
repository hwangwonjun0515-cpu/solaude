from fastapi import APIRouter

from titanic.service.titanic_service import TitanicService

router = APIRouter()

@router.get("/titanic")
async def get_titanic():
    # 타이타닉 화면의 통계 카드 데이터: train.csv, test.csv에서 계산
    stats = TitanicService().get_stats()
    return [
        {"label": "학습 데이터", "value": stats["train_count"], "unit": "명"},
        {"label": "테스트 데이터", "value": stats["test_count"], "unit": "명"},
        {"label": "학습 데이터 생존자", "value": stats["train_survivors"], "unit": "명"},
        {"label": "학습 데이터 생존율", "value": stats["train_survival_rate"], "unit": "%"},
    ]

if __name__ == "__main__":
    # 이 라우터만 임시 앱에 연결해 단독 실행 (본 서버 8080과 겹치지 않게 8081)
    import uvicorn
    from fastapi import FastAPI

    app = FastAPI()
    app.include_router(router)
    uvicorn.run(app, host="127.0.0.1", port=8081)
