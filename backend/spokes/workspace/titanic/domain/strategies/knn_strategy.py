from sklearn.neighbors import KNeighborsClassifier

from .learning_strategy import LearningStrategy


class KnnStrategy(LearningStrategy):

    def __init__(self):
        super().__init__("KNN")

    def create_model(self):
        return KNeighborsClassifier(n_neighbors=5)
