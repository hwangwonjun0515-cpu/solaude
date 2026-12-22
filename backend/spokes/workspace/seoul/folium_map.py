from .adapter.outbound.repository.file_seoul_map_repository import FileSeoulMapRepository
from .use_cases.interactors.folium_interactor import FoliumInteractor

# 서울 구별 지표 지도(html)를 data/derived_data/_seoul_map.html에 만든다
# 실행: 저장소 폴더에서 python -m backend.spokes.workspace.seoul.folium_map


class FoliumMap:

    def __init__(self):
        pass

    def create(self):
        # 파일 저장소를 만들어 interactor에 넣어 준다 (조립은 실행 스크립트가 한다)
        return FoliumInteractor(FileSeoulMapRepository()).create_map()


if __name__ == "__main__":
    print(FoliumMap().create())
