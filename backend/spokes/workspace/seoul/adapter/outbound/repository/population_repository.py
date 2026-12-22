from pathlib import Path

import pandas as pd

from ....use_cases.ports.seoul_repository_port import SeoulRepositoryPort


DATA_PATH = Path(__file__).resolve().parents[3] / "data" / "population.csv"


class PopulationRepository(SeoulRepositoryPort):

    def __init__(self, path: Path = DATA_PATH):
        self.path = path

    def extract(self) -> pd.DataFrame:
        # 1행은 한글 헤더, 2행이 영문 헤더(stats_yr, sigungu_nm, ..., popl_cnt, ...)
        frame = pd.read_csv(self.path, skiprows=[0])
        # 2025년 행만 남기고 서울시 합계(계) 행 제거
        frame = frame[(frame["stats_yr"] == 2025) & (frame["sigungu_nm"] != "계")]
        frame = frame[["sigungu_nm", "popl_cnt"]].rename(
            columns={"sigungu_nm": "district", "popl_cnt": "population"}
        )
        return frame.reset_index(drop=True)