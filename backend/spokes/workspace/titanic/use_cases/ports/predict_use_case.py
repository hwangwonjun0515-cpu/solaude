
from abc import ABC, abstractmethod

from sklearn.pipeline import Pipeline


class PredictUseCase(ABC):
    
    @abstractmethod
    def predict(self, gender: str, age: float, pclass: int) -> dict[str, bool | str]:
        ...
        
    @abstractmethod
    def train(self) -> Pipeline:
        ...
        
    @abstractmethod
    def create_pipeline(self) -> Pipeline:
        ...
        
    @abstractmethod
    def encode(gender: str, age: float, pclass: int) -> dict[str, int]:
        ...