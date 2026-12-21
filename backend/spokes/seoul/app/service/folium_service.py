"""_merge.csv의 구별 지표를 서울 구 경계 위에 붉은색 5분위로 칠한 지도(html)를 만든다.

오른쪽 위에서 칠할 지표를 고르고, 경찰서 위치를 켜고 끌 수 있다.
실행: backend 폴더에서 python -m seoul.service.folium_service
"""
import json
from pathlib import Path

import folium
import pandas as pd

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
GEO_PATH = DATA_DIR / "geo_data" / "seoul.json"
MERGE_PATH = DATA_DIR / "derived_data" / "_merge.csv"
MAP_PATH = DATA_DIR / "derived_data" / "_seoul_map.html"
TILE_URL = (
    "https://server.arcgisonline.com/ArcGIS/rest/services/"
    "Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}"
)
TILE_ATTR = "Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors"

# 5분위 색: 낮음 → 높음 (ColorBrewer Reds)
COLORS = ["#fee5d9", "#fcae91", "#fb6a4a", "#de2d26", "#a50f15"]

# 고를 수 있는 지표: (컬럼, 화면 이름). 첫 번째가 처음 보이는 지표
METRICS = [
    ("crime_count", "범죄 건수 (2021)"),
    ("crime_per_10k", "인구 1만 명당 범죄 (2021 범죄 ÷ 2025 인구)"),
    ("arrest_count", "검거 건수 (2021)"),
    ("cctv_count", "CCTV 수 (2025)"),
    ("population", "인구 (2025)"),
]

# 구를 가리키면 보여 줄 값: (컬럼, 화면 이름)
TOOLTIP_FIELDS = [
    ("district", "자치구"),
    ("population", "인구 (2025)"),
    ("cctv_count", "CCTV (2025)"),
    ("crime_count", "범죄 발생 (2021)"),
    ("crime_per_10k", "인구 1만 명당 범죄"),
    ("arrest_count", "범죄 검거 (2021)"),
]

LEGEND_HTML = """
<div style="position: fixed; bottom: 28px; left: 28px; z-index: 1000; background: white;
            padding: 12px 16px; border-radius: 8px; box-shadow: 0 1px 6px rgba(0,0,0,.25);
            font-size: 13px; line-height: 1.6;">
  <div style="font-weight: bold; margin-bottom: 6px;">선택한 지표 (5분위)</div>
  <div style="display: flex; align-items: center; gap: 4px;">
    <span style="margin-right: 4px;">낮음</span>{boxes}<span style="margin-left: 4px;">높음</span>
  </div>
  <div style="color: #555; margin-top: 6px;">구를 가리키면 모든 값이 보입니다.</div>
</div>
"""


class FoliumService:

    def __init__(self):
        pass

    def create_map(self, output_path: Path = MAP_PATH) -> Path:
        merged = pd.read_csv(MERGE_PATH, encoding="utf-8-sig")
        geo = json.loads(GEO_PATH.read_text(encoding="utf-8"))

        geo_districts = {feature["properties"]["name"] for feature in geo["features"]}
        if geo_districts != set(merged["district"]):
            raise ValueError(f"seoul.json과 _merge.csv의 구 이름이 다릅니다: {geo_districts ^ set(merged['district'])}")

        merged["crime_per_10k"] = (merged["crime_count"] / merged["population"] * 10000).round(1)
        rows = merged.set_index("district")

        # 툴팁에 쓰도록 구 경계 데이터에 값을 넣는다 (천 단위 쉼표)
        for feature in geo["features"]:
            name = feature["properties"]["name"]
            feature["properties"]["district"] = name
            for column, _ in TOOLTIP_FIELDS[1:]:
                value = rows.at[name, column]
                feature["properties"][column] = f"{value:,.1f}" if column == "crime_per_10k" else f"{int(value):,}"

        seoul_map = folium.Map(location=[37.5502, 126.982], zoom_start=11, tiles=None)
        # 배경: OpenStreetMap은 파일로 연 html(Referer 없음)의 타일 요청을 막아서, 키 없이 쓰는 Esri 회색 지도를 쓴다
        folium.TileLayer(TILE_URL, attr=TILE_ATTR, control=False).add_to(seoul_map)

        for index, (column, label) in enumerate(METRICS):
            # 25개 구를 값 순서대로 5개 구간(구간마다 5개 구)으로 나눠 색을 정한다
            level = pd.qcut(rows[column], len(COLORS), labels=False)
            fill = {name: COLORS[int(step)] for name, step in level.items()}
            layer = folium.FeatureGroup(name=label, overlay=False, show=index == 0)
            folium.GeoJson(
                geo,
                style_function=lambda feature, fill=fill: {
                    "fillColor": fill[feature["properties"]["name"]],
                    "fillOpacity": 0.85,
                    "color": "white",
                    "weight": 1.5,
                },
                highlight_function=lambda feature: {"weight": 3, "color": "#333"},
                tooltip=folium.GeoJsonTooltip(
                    fields=[field for field, _ in TOOLTIP_FIELDS],
                    aliases=[alias for _, alias in TOOLTIP_FIELDS],
                ),
            ).add_to(layer)
            layer.add_to(seoul_map)

        stations = folium.FeatureGroup(name="경찰서 위치", overlay=True, show=True)
        for _, row in merged.iterrows():
            folium.CircleMarker(
                location=[row["station_lat"], row["station_lng"]],
                radius=4,
                color="#67000d",
                weight=1,
                fill=True,
                fill_color="#67000d",
                fill_opacity=0.8,
                tooltip=f"{row['district']} 경찰서",
            ).add_to(stations)
        stations.add_to(seoul_map)

        folium.LayerControl(position="topright", collapsed=False).add_to(seoul_map)
        boxes = "".join(
            f'<span style="display:inline-block;width:26px;height:14px;background:{color};"></span>'
            for color in COLORS
        )
        seoul_map.get_root().html.add_child(folium.Element(LEGEND_HTML.format(boxes=boxes)))

        seoul_map.save(output_path)
        return output_path


if __name__ == "__main__":
    print(FoliumService().create_map())
