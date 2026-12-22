from pathlib import Path

import pandas as pd

from ....use_cases.ports.seoul_repository_port import SeoulRepositoryPort


DATA_PATH = Path(__file__).resolve().parents[3] / "data" / "cctv.xlsx"


class CctvRepository(SeoulRepositoryPort):

    def __init__(self, path: Path = DATA_PATH):
        self.path = path

    def extract(self) -> pd.DataFrame:
        # 1~2행은 제목·단위이고 3행이 헤더(순번, 구분, 2015년 ~ 2025년)
        frame = pd.read_excel(self.path, header=2)
        frame = frame[["구분", "2025년"]].rename(
            columns={"구분": "district", "2025년": "cctv_count"}
        )
        # 합계(계) 행과 하단 주석 행(구분이 비어 있음) 제거
        frame = frame[frame["district"].notna() & (frame["district"] != "계")]
        return frame.astype({"cctv_count": int}).reset_index(drop=True)
