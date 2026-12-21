from typing import Literal

from pydantic import BaseModel, Field


class TitanicModel():
    def __init__(self):
        pass





# 처리 방법 셀렉트의 선택지 하나: value는 영어 코드, label은 화면에 보일 한글
class TreatmentOption(BaseModel):
    value: str
    label: str





# POST /titanic/preprocess 요청: 사용하기로 체크한 원본 피처와 고른 처리 방법
class FeatureSelection(BaseModel):
    name: str
    treatment: str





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








# POST /predict 요청: 화면에서 입력한 성별·나이·객실 등급 (값은 영어 코드와 숫자)
class PredictRequest(BaseModel):
    gender: Literal["male", "female"]
    age: float = Field(ge=0, le=100)
    pclass: Literal[1, 2, 3]


