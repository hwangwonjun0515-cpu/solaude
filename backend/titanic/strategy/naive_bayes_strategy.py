from sklearn.naive_bayes import GaussianNB

from .learning_strategy import LearningStrategy


class NaiveBayesStrategy(LearningStrategy):

    def __init__(self):
        super().__init__("NaiveBayes")

    def create_model(self):
        return GaussianNB()
