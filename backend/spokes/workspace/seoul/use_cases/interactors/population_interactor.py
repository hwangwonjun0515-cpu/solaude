from ..ports.seoul_repository_port import SeoulRepositoryPort
from ..dtos.seoul_dto import DistrictPopulationResponse


class PopulationInteractor:

    def __init__(self, repository: SeoulRepositoryPort):
        # 어떤 저장소를 쓸지는 바깥(라우터)이 정해서 넣어 준다
        self.repository = repository

    def fetch_district_population(self) -> list[DistrictPopulationResponse]:
        # csv에서 뽑은 표를 응답 형식(구별 한 줄씩)으로 바꾼다
        frame = self.repository.extract()
        return [DistrictPopulationResponse(**row) for row in frame.to_dict("records")]
