from abc import ABC, abstractmethod
from pathlib import Path

import folium
import pandas as pd


class SeoulMapRepositoryPort(ABC):
    # 지도용 데이터(구별 합친 표 _merge.csv, 구 경계 seoul.json)를 읽고 만든 지도 html을 저장하는 저장소의 약속
    # 구현은 adapter/outbound/repository에 있다

    @abstractmethod
    def extract_merge(self) -> pd.DataFrame:
        ...

    @abstractmethod
    def extract_geo(self) -> dict:
        ...

    @abstractmethod
    def save_map(self, seoul_map: folium.Map, output_path: Path | None = None) -> Path:
        # output_path가 없으면 저장소가 정한 기본 위치에 저장하고, 저장한 경로를 돌려준다
        ...
