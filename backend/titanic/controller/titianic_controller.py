from fastapi import APIRouter, HTTPException, Query

from ..model.processing import PreprocessRequest, PreprocessResult, TitanicFeature, TitanicSummary, TrainPage
from ..service.extract_service import ExtractService

router = APIRouter()

@router.get("/titanic", response_model=TitanicSummary)
async def get_titanic():
    # 타이타닉 화면의 통계 카드 데이터: 계산과 키 매핑은 서비스가 하고, 라우터는 그대로 반환만 한다
    return ExtractService().get_stats()

@router.get("/titanic/features", response_model=list[TitanicFeature])
async def get_titanic_features():
    # 피처 엔지니어링 표 데이터: 진단 계산과 필드 구성은 서비스가 하고, 라우터는 그대로 반환만 한다
    return ExtractService().get_features()

@router.post("/titanic/preprocess", response_model=PreprocessResult)
async def preprocess_titanic(request: PreprocessRequest):
    # 고른 피처·처리 방법 적용: 계산은 서비스가 하고, 잘못된 선택(ValueError)은 400으로 돌려준다
    try:
        return ExtractService().apply_preprocess(request.features)
    except ValueError as error:
        raise HTTPException(400, str(error)) from error

@router.get("/titanic/train", response_model=TrainPage)
async def get_train_passenger(
    column: str = Query("all", max_length=30),
    keyword: str = Query("", max_length=100),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    # train.csv 원본 검색·페이지: 계산은 서비스가 하고, 잘못된 열 이름(ValueError)은 400으로 돌려준다
    try:
        return ExtractService().get_train_page(column, keyword, page, page_size)
    except ValueError as error:
        raise HTTPException(400, str(error)) from error

@router.get("/titanic/test", response_model=TitanicSummary)
async def get_test_passenger():
    # 아직 구현 전: None을 돌려주면 응답 검증에서 500이 나므로 명확히 501로 실패 처리한다
    raise HTTPException(501, "test 승객 조회는 아직 구현되지 않았습니다.")

@router.get("/titanic/survivors", response_model=TitanicSummary)
async def get_survivors():
    # 아직 구현 전: None을 돌려주면 응답 검증에서 500이 나므로 명확히 501로 실패 처리한다
    raise HTTPException(501, "생존자 조회는 아직 구현되지 않았습니다.")

if __name__ == "__main__":
    # 이 라우터만 임시 앱에 연결해 단독 실행 (본 서버 8080과 겹치지 않게 8081)
    import uvicorn
    from fastapi import FastAPI

    app = FastAPI()
    app.include_router(router)
    uvicorn.run(app, host="127.0.0.1", port=8081)
