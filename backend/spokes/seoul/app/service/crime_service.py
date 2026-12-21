from ...domain.model.crime_model import CrimeModel, DistrictCrimeResponse


class CrimeService:

    def fetch_district_crime(self) -> list[DistrictCrimeResponse]:
        # csv에서 뽑은 표를 응답 형식(구별 한 줄씩)으로 바꾼다
        frame = CrimeModel().extract()
        return [DistrictCrimeResponse(**row) for row in frame.to_dict("records")]
