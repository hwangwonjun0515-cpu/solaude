from ...domain.model.cctv_model import CCTVModel, DistrictCctvResponse


class CCTVService:

    def fetch_district_cctv(self) -> list[DistrictCctvResponse]:
        # 엑셀에서 뽑은 표를 응답 형식(구별 한 줄씩)으로 바꾼다
        frame = CCTVModel().extract()
        return [DistrictCctvResponse(**row) for row in frame.to_dict("records")]
