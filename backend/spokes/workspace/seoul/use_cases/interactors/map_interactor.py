import pandas as pd

from ...domain.builder.allocation_builder import AllocationBuilder
from ...domain.entities.seoul_entity import SeoulEntity
from ..dtos.seoul_dto import DistrictMap, MetricLevels
from ..ports.seoul_map_repository_port import SeoulMapRepositoryPort

LEVEL_COUNT = 5  # 지도 색 5분위
LEVEL_METRICS = ["crime_count", "crime_per_10k", "arrest_count", "cctv_count", "population"]


class MapInteractor:

    def __init__(self, repository: SeoulMapRepositoryPort):
        # 데이터를 어디서 읽을지는 바깥(라우터)이 저장소를 만들어 넣어 준다
        self.repository = repository

    def seoul_models(self) -> list[SeoulEntity]:
        # _merge.csv 한 줄씩 빌더로 SeoulEntity을 만든다
        frame = self.repository.extract_merge()
        return [
            AllocationBuilder()
            .district(row["district"])
            .cctv_count(int(row["cctv_count"]))
            .crime_count(int(row["crime_count"]))
            .arrest_count(int(row["arrest_count"]))
            .population(int(row["population"]))
            .station_lat(float(row["station_lat"]))
            .station_lng(float(row["station_lng"]))
            .build()
            for row in frame.to_dict("records")
        ]

    def district_maps(self) -> list[DistrictMap]:
        models = {model.district: model for model in self.seoul_models()}
        geo = self.repository.extract_geo()

        missing = {feature["properties"]["name"] for feature in geo["features"]} - set(models)
        if missing:
            raise ValueError(f"_merge.csv에 없는 구가 있습니다: {sorted(missing)}")

        # 인구 1만 명당 범죄 = 2021 범죄 ÷ 2025 인구 × 10000
        frame = pd.DataFrame([
            {
                "district": model.district,
                "crime_count": model.crime_count,
                "crime_per_10k": round(model.crime_count / model.population * 10000, 1),
                "arrest_count": model.arrest_count,
                "cctv_count": model.cctv_count,
                "population": model.population,
            }
            for model in models.values()
        ]).set_index("district")
        # 25개 구를 값 순서대로 5개 구간으로 나눈다 (같은 값이 있어도 구간이 고르게 나뉘도록 순위로 자름)
        levels = pd.DataFrame({
            metric: pd.qcut(frame[metric].rank(method="first"), LEVEL_COUNT, labels=False).astype(int)
            for metric in LEVEL_METRICS
        })

        district_maps = []
        for feature in geo["features"]:
            district = feature["properties"]["name"]
            model = models[district]
            district_maps.append(DistrictMap(
                district=district,
                crime_count=model.crime_count,
                arrest_count=model.arrest_count,
                crime_per_10k=float(frame.at[district, "crime_per_10k"]),
                cctv_count=model.cctv_count,
                population=model.population,
                station_lat=model.station_lat,
                station_lng=model.station_lng,
                levels=MetricLevels(**{metric: int(levels.at[district, metric]) for metric in LEVEL_METRICS}),
                boundary=feature["geometry"]["coordinates"][0],
            ))
        return district_maps
