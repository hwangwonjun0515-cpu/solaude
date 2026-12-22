from pathlib import Path

from .adapter.outbound.repository.csv_titanic_repository import CsvTitanicRepository
from .use_cases.interactors.titanic_interactor import TitanicInteractor

# 캐글 제출 파일(submission.csv)을 이 파일과 같은 폴더에 만든다
# 실행: 저장소 폴더에서 python -m backend.spokes.workspace.titanic.submit_titanic
OUTPUT_PATH = Path(__file__).resolve().parent / "submission.csv"


def main():
    service = TitanicInteractor(CsvTitanicRepository())
    service.preprocess()

    # 6개 알고리즘을 교차검증으로 채점하고 가장 점수가 높은 것을 고른다
    scores = service.learning()
    best_name = max(scores, key=scores.get)
    best_strategy = next(strategy for strategy in service.strategies if strategy.name == best_name)
    for name, score in sorted(scores.items(), key=lambda item: item[1], reverse=True):
        print(f"{name:<20} {score:.4f}")

    # 고른 알고리즘으로 train 전체를 학습하고 test를 예측한 뒤 csv로 저장한다
    service.modeling(best_strategy)
    service.postprocessing()
    rows = service.submit(OUTPUT_PATH)

    print(f"선택: {best_name} ({scores[best_name]:.4f})")
    print(f"저장: {OUTPUT_PATH} ({len(rows)}행)")


if __name__ == "__main__":
    main()
