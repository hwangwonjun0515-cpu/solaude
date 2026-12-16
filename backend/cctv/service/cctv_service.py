from ..model.cctv_model import CctvModel


class CctvService:

    def fetch_initial_data(self) -> CctvModel:
        # TODO: 실제 CCTV 데이터 조회(파일·DB·API) 로직 구현
        return CctvModel()

    def increment(self, current: CctvModel) -> CctvModel:
        return current.model_copy(update={"count": current.count + 1})
