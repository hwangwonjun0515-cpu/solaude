from ..entities.seoul_entity import SeoulEntity


class AllocationBuilder:
    # SeoulEntity을 한 값씩 채워 만든다
    # 사용: AllocationBuilder().district("강남구").cctv_count(7364)...station_lng(127.06).build()

    def __init__(self):
        self._model = SeoulEntity()

    def district(self, value: str) -> "AllocationBuilder":
        self._model.district = value
        return self

    def cctv_count(self, value: int) -> "AllocationBuilder":
        self._model.cctv_count = value
        return self

    def crime_count(self, value: int) -> "AllocationBuilder":
        self._model.crime_count = value
        return self

    def arrest_count(self, value: int) -> "AllocationBuilder":
        self._model.arrest_count = value
        return self

    def population(self, value: int) -> "AllocationBuilder":
        self._model.population = value
        return self

    def station_lat(self, value: float) -> "AllocationBuilder":
        self._model.station_lat = value
        return self

    def station_lng(self, value: float) -> "AllocationBuilder":
        self._model.station_lng = value
        return self

    def build(self) -> SeoulEntity:
        model = self._model
        # 빠진 값이 있는 모델은 만들지 않는다
        missing = [
            name for name in (
                "district", "cctv_count", "crime_count", "arrest_count", "population", "station_lat", "station_lng",
            )
            if getattr(model, name) is None
        ]
        if missing:
            raise ValueError(f"SeoulEntity에 빠진 값이 있습니다: {missing}")
        self._model = SeoulEntity()
        return model
