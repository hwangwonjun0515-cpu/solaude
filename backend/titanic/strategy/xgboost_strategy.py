from xgboost import XGBClassifier

from .learning_strategy import LearningStrategy


class XGBoostStrategy(LearningStrategy):

    def __init__(self):
        super().__init__("XGBoost")

    def create_model(self):
        return XGBClassifier(random_state=42)
