from pathlib import Path

import pandas as pd
from pydantic import BaseModel, Field


DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "crime.csv"

# 범죄 종류(한글) → 컬럼 이름에 쓸 영문
CRIME_TYPES = {
    "살인": "murder",
    "강도": "robbery",
    "강간·강제추행": "sexual_assault",
    "절도": "theft",
    "폭력": "violence",
}


class CrimeModel:

    def __init__(self, path: Path = DATA_PATH):
        self.path = path

    def extract(self) -> pd.DataFrame:
        # 1행은 한글 헤더, 2행이 영문 헤더(yr, signgu, crmn, ocrn_cnt, arst_cnt)
        frame = pd.read_csv(self.path, skiprows=[0])
        frame = frame[frame["yr"] == 2021]

        unknown = set(frame["crmn"]) - set(CRIME_TYPES)
        if unknown:
            raise ValueError(f"알 수 없는 범죄 종류가 있습니다: {unknown}")
        frame = frame.assign(crmn=frame["crmn"].map(CRIME_TYPES))

        # 구마다 한 줄: 범죄 5종 각각의 발생 수(_count)와 검거 수(_arrest)를 컬럼으로 펼친다
        frame = frame.pivot(index="signgu", columns="crmn", values=["ocrn_cnt", "arst_cnt"])
        frame.columns = [
            f"{crime}_{'count' if value == 'ocrn_cnt' else 'arrest'}"
            for value, crime in frame.columns
        ]
        columns = [
            f"{crime}_{kind}" for crime in CRIME_TYPES.values() for kind in ("count", "arrest")
        ]
        frame = frame[columns].rename_axis("district").reset_index()
        return frame.astype({column: int for column in columns})


# GET /crime 응답 한 줄: 구 이름과 2021년 범죄 5종별 발생·검거 수
class DistrictCrimeResponse(BaseModel):
    district: str
    murder_count: int = Field(ge=0)
    murder_arrest: int = Field(ge=0)
    robbery_count: int = Field(ge=0)
    robbery_arrest: int = Field(ge=0)
    sexual_assault_count: int = Field(ge=0)
    sexual_assault_arrest: int = Field(ge=0)
    theft_count: int = Field(ge=0)
    theft_arrest: int = Field(ge=0)
    violence_count: int = Field(ge=0)
    violence_arrest: int = Field(ge=0)
