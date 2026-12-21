from sklearn.svm import SVC

from .learning_strategy import LearningStrategy


class SVMStrategy(LearningStrategy):

    def __init__(self):
        super().__init__("SVM")

    def create_model(self):
        return SVC(kernel="rbf")
