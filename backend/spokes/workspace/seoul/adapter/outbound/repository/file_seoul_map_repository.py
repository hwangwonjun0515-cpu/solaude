import json
from pathlib import Path

import folium
import pandas as pd

from ....use_cases.ports.seoul_map_repository_port import SeoulMapRepositoryPort

DATA_DIR = Path(__file__).resolve().parents[3] / "data"
GEO_PATH = DATA_DIR / "geo_data" / "seoul.json"
MERGE_PATH = DATA_DIR / "derived_data" / "_merge.csv"
MAP_PATH = DATA_DIR / "derived_data" / "_seoul_map.html"


class FileSeoulMapRepository(SeoulMapRepositoryPort):
    # data 폴더의 _merge.csv·seoul.json을 읽고, folium 지도를 html 파일로 저장한다

    def __init__(self):
        pass

    def extract_merge(self) -> pd.DataFrame:
        return pd.read_csv(MERGE_PATH, encoding="utf-8-sig")

    def extract_geo(self) -> dict:
        return json.loads(GEO_PATH.read_text(encoding="utf-8"))

    def save_map(self, seoul_map: folium.Map, output_path: Path | None = None) -> Path:
        path = MAP_PATH if output_path is None else output_path
        seoul_map.save(path)
        return path
