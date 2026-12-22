import pytest

from ..adapter.outbound.repository.csv_titanic_repository import CsvTitanicRepository
from ..domain.strategies.decision_tree_strategy import DecisionTreeStrategy
from ..use_cases.interactors.titanic_interactor import TitanicInteractor


# 전처리 → 모델 선택 → 학습(스코어링) → 후처리(예측)까지만 검사한다. submit(제출)은 범위 밖.
class TestTitanic:

    @classmethod
    def setup_class(cls):
        # 전처리는 csv를 읽어 느리므로 클래스 전체에서 한 번만 한다
        cls.service = TitanicInteractor(CsvTitanicRepository())
        cls.service.preprocess()

    def test_learning_before_preprocess_fails(self):
        with pytest.raises(RuntimeError):
            TitanicInteractor(CsvTitanicRepository()).learning()

    def test_preprocess(self):
        service = self.service
        assert service.train.shape == (891, 6)
        assert service.test.shape == (418, 6)
        assert len(service.label) == 891
        assert set(service.label) == {0, 1}
        assert len(service.test_ids) == 418
        # 인코딩 결과에 빈 값이 없어야 학습할 수 있다
        assert not service.train.isna().any().any()
        assert not service.test.isna().any().any()

    def test_learning_scores_all_strategies(self):
        # 전략을 고르지 않으면 6개 알고리즘을 모두 채점한다
        scores = self.service.learning()
        assert set(scores) == {"DecisionTree", "RandomForest", "LogisticRegression", "NaiveBayes", "SVM", "XGBoost"}
        for name, score in scores.items():
            # 정확도는 0~1 사이, 모두 사망으로 찍는 수준(약 0.62)보다는 높아야 한다
            assert 0.62 < score <= 1.0, f"{name}: {score}"

    def test_learning_scores_selected_strategy(self):
        service = TitanicInteractor(CsvTitanicRepository())
        service.preprocess()
        service.modeling(DecisionTreeStrategy())
        scores = service.learning()
        assert list(scores) == ["DecisionTree"]

    def test_postprocessing_without_strategy_fails(self):
        service = TitanicInteractor(CsvTitanicRepository())
        service.preprocess()
        with pytest.raises(RuntimeError):
            service.postprocessing()

    def test_postprocessing_predicts_test_set(self):
        service = TitanicInteractor(CsvTitanicRepository())
        service.preprocess()
        service.modeling(DecisionTreeStrategy())
        predictions = service.postprocessing()
        assert len(predictions) == 418
        assert set(predictions) <= {0, 1}
        assert service.predictions == predictions
        assert service.estimator is not None
