from abc import ABC, abstractmethod
from pathlib import Path


class TitanicRepositoryPort(ABC):
    # 승객 csv(train·test)를 읽고 캐글 제출 파일을 쓰는 저장소의 약속. 구현은 adapter/outbound/repository에 있다

    @abstractmethod
    def extract_train_data(self) -> list[dict[str, str]]:
        ...

    @abstractmethod
    def extract_test_data(self) -> list[dict[str, str]]:
        ...

    @abstractmethod
    def save_submission(self, rows: list[dict[str, int]], output_path: str | Path) -> None:
        ...
