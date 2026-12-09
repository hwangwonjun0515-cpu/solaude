import csv
import logging
from pathlib import Path

logger = logging.getLogger(__name__)

TRAIN_CSV = Path(__file__).resolve().parent.parent / "data" / "train.csv"
TEST_CSV = Path(__file__).resolve().parent.parent / "data" / "test.csv"


class TitanicService():

    def __init__(self):
        pass

    def extract_train_data(self):
        with TRAIN_CSV.open(encoding="utf-8", newline="") as file:
            train_data = list(csv.DictReader(file))
        logger.info("train.csv 데이터 개수: %d", len(train_data))
        return train_data

    def extract_test_data(self):
        with TEST_CSV.open(encoding="utf-8", newline="") as file:
            test_data = list(csv.DictReader(file))
        logger.info("test.csv 데이터 개수: %d", len(test_data))
        return test_data

    def get_stats(self):
        train_data = self.extract_train_data()
        test_data = self.extract_test_data()
        train_survivors = sum(1 for passenger in train_data if passenger["Survived"] == "1")
        stats = {
            "train_count": len(train_data),
            "test_count": len(test_data),
            "train_survivors": train_survivors,
            "train_survival_rate": round(train_survivors / len(train_data) * 100, 1),
        }
        logger.info("타이타닉 통계: %s", stats)
        return stats

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    data = TitanicService().extract_train_data()
    stats = TitanicService().get_stats()
