from abc import ABC, abstractmethod

import pandas as pd


class SeoulRepositoryPort(ABC):
    # 원본 데이터(엑셀·csv)를 구별 표로 읽어 오는 저장소의 약속. 구현은 adapter/outbound/repository에 있다

    @abstractmethod
    def extract(self) -> pd.DataFrame:
        ...
