from typing import Literal

from pydantic import BaseModel, Field


class TitanicModel():
    def __init__(self):
        pass


# GET /titanic 응답 계약: 프론트의 TitanicSummary 타입과 필드명이 같아야 한다
class TitanicSummary(BaseModel):
    count: int
    test_count: int
    survivor_count: int
    survival_rate: float


# 처리 방법 셀렉트의 선택지 하나: value는 영어 코드, label은 화면에 보일 한글
class TreatmentOption(BaseModel):
    value: str
    label: str


# GET /titanic/features 응답 계약: 프론트의 TitanicFeature 타입과 필드명이 같아야 한다
class TitanicFeature(BaseModel):
    group: str                 # original(train.csv 원본 열) / derived(원본에서 만든 파생 피처)
    is_target: bool            # 정답 컬럼(Survived)이면 True: 사용 여부를 바꿀 수 없음
    name: str                  # API 필드명 (snake_case, PASSENGER_COLUMNS의 key와 같음)
    column: str                # train.csv 원래 열 이름 (영어)
    label: str                 # 한글 이름
    data_type: str             # integer / float / categorical / text
    scale: str                 # nominal / ordinal / ratio
    variable_kind: str         # categorical(범주형) / numerical(수치형)
    missing_count: int | None  # 파생 피처는 아직 계산하지 않아 None
    missing_rate: float | None # %
    outlier_count: int | None  # 수치형(비율 척도)만 IQR로 계산, 나머지는 None
    lower_bound: float | None
    upper_bound: float | None
    is_used: bool              # 사용 여부 기본값
    treatment_options: list[TreatmentOption]
    default_treatment: str | None  # None이면 사람이 직접 골라야 함


# POST /titanic/preprocess 요청: 사용하기로 체크한 원본 피처와 고른 처리 방법
class FeatureSelection(BaseModel):
    name: str
    treatment: str


class PreprocessRequest(BaseModel):
    features: list[FeatureSelection]


# 결과 표의 열 하나: name은 영어 키(rows의 키와 같음), label은 화면에 보일 한글, source_column은 csv 스타일 영어 이름
class ResultColumn(BaseModel):
    name: str
    label: str
    source_column: str


# 결과 표의 행 하나: values는 열 키별 값, changed_columns는 원본 값과 달라진 열 키
class ResultRow(BaseModel):
    values: dict[str, str | int | float | None]
    changed_columns: list[str]


# POST /titanic/preprocess 응답: 적용 전후 요약과 적용된 전체 행
class PreprocessResult(BaseModel):
    before_row_count: int          # 적용 전 행 수
    row_count: int                 # 적용 후 행 수
    dropped_row_count: int         # 결측 행 삭제로 빠진 행 수
    selected_feature_count: int    # 사용한 원본 피처 수 (정답 컬럼 제외)
    excluded_feature_count: int    # 제외한 원본 피처 수
    missing_count: int             # 적용 후에도 남은 빈 값 수
    filled_missing_count: int      # 처리 방법으로 채운 빈 값 수
    changed_row_count: int         # 원본 값이 하나라도 바뀐 행 수
    columns: list[ResultColumn]
    rows: list[ResultRow]          # 적용 후 전체 행


# GET /titanic/train 응답: train.csv 원본을 검색·페이지로 나눈 결과 (값은 csv 문자열 그대로, 빈 칸은 None)
class TrainPage(BaseModel):
    total_count: int               # 검색 조건에 맞는 전체 행 수
    page: int                      # 1부터 시작
    page_count: int
    columns: list[ResultColumn]
    rows: list[dict[str, str | None]]


# GET /titanic/scores 응답: 알고리즘별 5-fold 교차검증 정확도 (점수 높은 순)
class AlgorithmScore(BaseModel):
    rank: int          # 1부터 시작하는 순위
    name: str          # 알고리즘 이름 (전략의 name)
    score: float       # 0~1 사이 평균 정확도, 소수 넷째 자리
    accuracy: float    # score를 %로 바꾼 값, 소수 첫째 자리


# POST /predict 요청: 화면에서 입력한 성별·나이·객실 등급 (값은 영어 코드와 숫자)
class PredictRequest(BaseModel):
    gender: Literal["male", "female"]
    age: float = Field(ge=0, le=100)
    pclass: Literal[1, 2, 3]


# POST /predict 응답: 생존 여부와 예측에 쓴 알고리즘 이름
class PredictResult(BaseModel):
    survived: bool
    algorithm: str
