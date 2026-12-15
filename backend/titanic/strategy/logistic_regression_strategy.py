from sklearn.linear_model import LogisticRegression

from .learning_strategy import LearningStrategy


class LogisticRegressionStrategy(LearningStrategy):

    def __init__(self):
        super().__init__("LogisticRegression")

    def create_model(self):
        return LogisticRegression(max_iter=1000)
