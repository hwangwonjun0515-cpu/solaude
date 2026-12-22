import csv
from pathlib import Path

from ....use_cases.ports.titanic_repository_port import TitanicRepositoryPort

DATA_DIR = Path(__file__).resolve().parents[3] / "data"
TRAIN_CSV = DATA_DIR / "train.csv"
TEST_CSV = DATA_DIR / "test.csv"


class CsvTitanicRepository(TitanicRepositoryPort):
    # data 폴더의 train.csv·test.csv를 한 줄씩 dict로 읽고, 제출 결과를 csv로 쓴다

    def __init__(self):
        pass

    def extract_train_data(self) -> list[dict[str, str]]:
        with TRAIN_CSV.open(encoding="utf-8", newline="") as file:
            return list(csv.DictReader(file))

    def extract_test_data(self) -> list[dict[str, str]]:
        with TEST_CSV.open(encoding="utf-8", newline="") as file:
            return list(csv.DictReader(file))

    def save_submission(self, rows: list[dict[str, int]], output_path: str | Path) -> None:
        with Path(output_path).open("w", encoding="utf-8", newline="") as file:
            writer = csv.DictWriter(file, fieldnames=["PassengerId", "Survived"])
            writer.writeheader()
            writer.writerows(rows)
