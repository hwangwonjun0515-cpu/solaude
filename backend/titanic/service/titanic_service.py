import csv
import logging
from pathlib import Path

logger = logging.getLogger(__name__)

TRAIN_CSV = Path(__file__).resolve().parent.parent / "data" / "train.csv"


class TitanicService():

    def __init__(self):
        pass

    def extract_train_data(self):
        with TRAIN_CSV.open(encoding="utf-8", newline="") as file:
            train_data = list(csv.DictReader(file))
        logger.info("train.csv 데이터 개수: %d", len(train_data))
        return train_data

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    data = TitanicService().extract_train_data()