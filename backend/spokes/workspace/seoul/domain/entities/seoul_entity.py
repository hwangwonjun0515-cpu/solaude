class SeoulEntity:
    # _merge.csv 한 줄(구 하나)의 스키마를 프로퍼티로 다룬다. 값은 AllocationBuilder가 채운다

    def __init__(self):
        self._district: str | None = None
        self._cctv_count: int | None = None
        self._crime_count: int | None = None
        self._arrest_count: int | None = None
        self._population: int | None = None
        self._station_lat: float | None = None
        self._station_lng: float | None = None

    @property
    def district(self) -> str | None:
        return self._district

    @district.setter
    def district(self, value: str) -> None:
        self._district = value

    @property
    def cctv_count(self) -> int | None:
        return self._cctv_count

    @cctv_count.setter
    def cctv_count(self, value: int) -> None:
        self._cctv_count = value

    @property
    def crime_count(self) -> int | None:
        return self._crime_count

    @crime_count.setter
    def crime_count(self, value: int) -> None:
        self._crime_count = value

    @property
    def arrest_count(self) -> int | None:
        return self._arrest_count

    @arrest_count.setter
    def arrest_count(self, value: int) -> None:
        self._arrest_count = value

    @property
    def population(self) -> int | None:
        return self._population

    @population.setter
    def population(self, value: int) -> None:
        self._population = value

    @property
    def station_lat(self) -> float | None:
        return self._station_lat

    @station_lat.setter
    def station_lat(self, value: float) -> None:
        self._station_lat = value

    @property
    def station_lng(self) -> float | None:
        return self._station_lng

    @station_lng.setter
    def station_lng(self, value: float) -> None:
        self._station_lng = value
