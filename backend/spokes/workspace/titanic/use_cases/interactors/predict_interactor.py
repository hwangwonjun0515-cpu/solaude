import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from ...domain.entities.titanic_entity import TitanicEntity
from ...domain.strategies.svm_strategy import SvmStrategy
from .titanic_interactor import TitanicInteractor
from ..ports.predict_use_case import PredictUseCase
from ..ports.titanic_repository_port import TitanicRepositoryPort


class PredictInteractor(PredictUseCase):
    """05 생존 예측: 성별·나이·객실 등급 3개만으로 학습한 모델로 생존 여부를 예측한다."""

    # 화면에서 받는 3개 입력에 해당하는 피처 (인코딩 규칙은 TitanicEntity와 같다)
    FEATURE_COLUMNS = ["Pclass", "Gender", "AgeGroup"]

    def __init__(self, repository: TitanicRepositoryPort):
        self.repository = repository
        # 3개 피처 5-fold 교차검증에서 가장 높았던 SVM(0.7912)을 쓴다
        self.strategy = SvmStrategy()

    def predict(self, gender: str, age: float, pclass: int) -> dict[str, bool | str]:
        estimator = self.train()
        features = pd.DataFrame([self.encode(gender, age, pclass)], columns=self.FEATURE_COLUMNS)
        survived = int(estimator.predict(features)[0]) == 1
        return {"survived": survived, "algorithm": self.strategy.name}

    def train(self) -> Pipeline:
        # train.csv 전체를 기존 전처리(TitanicInteractor.preprocess)로 인코딩한 뒤 3개 피처만 골라 학습한다
        service = TitanicInteractor(self.repository)
        service.preprocess()
        estimator = self.create_pipeline()
        estimator.fit(service.train[self.FEATURE_COLUMNS], service.label)
        return estimator

    def create_pipeline(self) -> Pipeline:
        # 공통 파이프라인(LearningStrategy.create_pipeline)은 6개 피처용이라 3개 피처용으로 따로 만든다
        preprocessing = ColumnTransformer(
            [
                ("nominal", OneHotEncoder(handle_unknown="ignore"), ["Gender"]),
                ("ordinal", StandardScaler(), ["Pclass", "AgeGroup"]),
            ],
            sparse_threshold=0.0,
        )
        return Pipeline([("preprocessing", preprocessing), ("model", self.strategy.create_model())])

    @staticmethod
    def encode(gender: str, age: float, pclass: int) -> dict[str, int]:
        # 학습 때와 같은 규칙으로 인코딩: TitanicEntity의 encode_gender·encode_age를 그대로 쓴다
        passenger = TitanicEntity(
            passenger_id=0, survived=None, pclass=pclass, name="", gender=gender, age=age,
            sib_sp=0, parch=0, ticket="", fare=None, cabin=None, embarked=None,
        )
        return {"Pclass": pclass, "Gender": passenger.encode_gender(), "AgeGroup": passenger.encode_age()}
