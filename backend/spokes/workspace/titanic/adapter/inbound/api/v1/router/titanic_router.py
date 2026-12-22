from fastapi import APIRouter, HTTPException, Query

from ..schema.titanic_schema import (
    AlgorithmScore,
    PredictRequest,
    PredictResult,
    PreprocessRequest,
    PreprocessResult,
    TitanicFeature,
    TitanicSummary,
    TrainPage,
)
from ......use_cases.interactors.extract_interactor import ExtractInteractor
from ......use_cases.interactors.predict_interactor import PredictInteractor
from ......use_cases.interactors.titanic_interactor import TitanicInteractor
from .....outbound.repository.csv_titanic_repository import CsvTitanicRepository

router = APIRouter()


@router.get("/titanic", response_model=TitanicSummary)
async def get_titanic():
    # 타이타닉 화면의 통계 카드 데이터: 계산과 키 매핑은 서비스가 하고, 라우터는 그대로 반환만 한다
    return ExtractInteractor(CsvTitanicRepository()).get_stats()


@router.get("/titanic/features", response_model=list[TitanicFeature])
async def get_titanic_features():
    # 피처 엔지니어링 표 데이터: 진단 계산과 필드 구성은 서비스가 하고, 라우터는 그대로 반환만 한다
    return ExtractInteractor(CsvTitanicRepository()).get_features()


@router.post("/titanic/preprocess", response_model=PreprocessResult)
async def preprocess_titanic(request: PreprocessRequest):
    # 고른 피처·처리 방법 적용: 계산은 서비스가 하고, 잘못된 선택(ValueError)은 400으로 돌려준다
    try:
        return ExtractInteractor(CsvTitanicRepository()).apply_preprocess(request.features)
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
        return ExtractInteractor(CsvTitanicRepository()).get_train_page(column, keyword, page, page_size)
    except ValueError as error:
        raise HTTPException(400, str(error)) from error


@router.get("/titanic/scores", response_model=list[AlgorithmScore])
def get_algorithm_scores():
    # 04 모델 학습 화면: 교차검증 채점과 순위 매기기는 서비스가 하고, 라우터는 그대로 반환만 한다
    # 학습에 몇 초 걸리는 동기 작업이라 async가 아닌 def로 둬서 다른 요청을 막지 않게 한다
    return TitanicInteractor(CsvTitanicRepository()).get_algorithm_scores()


@router.get("/titanic/test", response_model=TitanicSummary)
async def get_test_passenger():
    # 아직 구현 전: None을 돌려주면 응답 검증에서 500이 나므로 명확히 501로 실패 처리한다
    raise HTTPException(501, "test 승객 조회는 아직 구현되지 않았습니다.")


@router.get("/titanic/survivors", response_model=TitanicSummary)
async def get_survivors():
    # 아직 구현 전: None을 돌려주면 응답 검증에서 500이 나므로 명확히 501로 실패 처리한다
    raise HTTPException(501, "생존자 조회는 아직 구현되지 않았습니다.")


@router.post("/predict", response_model=PredictResult)
def predict(request: PredictRequest):
    # 05 생존 예측: 입력 검증은 PredictRequest가, 학습·인코딩·예측은 서비스가 하고, 라우터는 그대로 반환만 한다
    # 요청마다 모델을 학습하는 동기 작업이라 async가 아닌 def로 둔다
    return PredictInteractor(CsvTitanicRepository()).predict(request.gender, request.age, request.pclass)


if __name__ == "__main__":
    # 이 라우터만 임시 앱에 연결해 단독 실행 (본 서버 8080과 겹치지 않게 8081)
    import uvicorn
    from fastapi import FastAPI

    app = FastAPI()
    app.include_router(router)
    uvicorn.run(app, host="127.0.0.1", port=8081)
