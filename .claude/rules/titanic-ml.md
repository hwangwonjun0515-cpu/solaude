# 타이타닉 생존 예측 ML 규칙

`backend/spokes/workspace/titanic/`에만 적용하는 프로젝트별 규칙이다. (헥사고날 + 클린 + DDD 구조, `/solaude-refactoring` 2026-12-22 적용)
공통 원칙은 `machine-learning.md`(MASTER ML RULES)를 따르고, 이 문서는 그 원칙을 타이타닉에서 어떻게 구현했는지 정한다.
우선순위: `CLAUDE.md` > `machine-learning.md` > 이 문서

---

## 1. 문제 정의
- 문제 유형: 이진 분류 (`Survived`: 0 사망, 1 생존)
- 데이터: `backend/spokes/workspace/titanic/data/train.csv` 891명(정답 있음), `test.csv` 418명(정답 없음, 최종 예측 대상)
- 평가 지표: 정확도(accuracy)
- 기준선: **0.62** (전원을 "사망"으로 찍었을 때의 정확도)

## 2. 계층 구성 (MASTER 1.2 대응)

| MASTER 영역 | 타이타닉 구현 |
|---|---|
| Data Access | `adapter/outbound/repository/csv_titanic_repository.py`의 `CsvTitanicRepository` (`TitanicRepositoryPort` 구현: csv 읽기, 제출 파일 쓰기) |
| Extract | `use_cases/interactors/extract_interactor.py`의 `ExtractInteractor.extract_train_data()` / `extract_test_data()` (저장소에서 받아 개수 기록) |
| Preprocessing + Feature Engineering | `domain/entities/titanic_entity.py`의 `TitanicEntity` (`from_row` → `to_features`) |
| Strategy | `domain/strategies/*_strategy.py` (`LearningStrategy` 상속) |
| Learning + Evaluation | `TitanicInteractor.learning()` (교차검증 채점) |
| Final Training + Inference + Postprocessing | `TitanicInteractor.postprocessing()` |
| Submission | `TitanicInteractor.submit()` (csv 쓰기는 저장소의 `save_submission()`) |

- 규모가 작아 Learning과 Evaluation, Final Training과 Inference를 한 메서드로 합쳤다. (MASTER 1.2 SHOULD)
- MUST: interactor는 파일을 직접 열지 않는다. 저장소를 생성자로 받는다: `TitanicInteractor(CsvTitanicRepository())`. 라우터·테스트·`submit_titanic.py`가 저장소를 만들어 넣는다. (MASTER 1.2 "데이터 접근과 학습 분리")
- MUST: 클래스·함수 이름을 바꾸면 그 이름을 쓰는 모든 import를 같이 고친다.
  (2026-12-16: `Passenger` → `TitanicModel`, `read_train` → `extract_train_data` 변경 후 옛 이름이 남아 서버와 학습이 모두 실패했다.)

## 3. 실행 순서

```text
preprocess() → modeling(전략) → learning() → postprocessing() → submit()
```

- `modeling()`을 생략하면 `learning()`이 등록된 전략 전부를 채점한다.
- 순서를 어기면 `RuntimeError`:
  - 전처리 전에 `learning()` / `postprocessing()`
  - 전략 없이 `postprocessing()`
  - 예측 전에 `submit()`
- `preprocess()`나 `modeling()`을 다시 부르면 `estimator`, `predictions`를 비운다.

## 4. 피처와 인코딩 (`TitanicEntity.to_features`)

학습 피처 6개: `Pclass, Gender, Title, AgeGroup, FareBand, Embarked`

| 피처 | 척도 | 규칙 | 결측 처리와 이유 |
|---|---|---|---|
| Pclass | 서열 | 1·2·3 그대로 | 결측 없음 |
| Gender | 명목 | male 1, female 2 | 결측 없음 |
| Title | 명목 | 이름의 쉼표~마침표 사이 호칭 → 1~7 | 못 찾으면 0 (기타 호칭 범주) |
| AgeGroup | 서열 | 13 미만 1 / 19 미만 2 / 40 미만 3 / 60 미만 4 / 이상 5 | 0: 나이 결측(177명)이 많아 "모름"을 별도 범주로 둠 |
| FareBand | 서열 | 26 초과 1 / 8.6625 초과 2 / 이하 3 | 3: test에 1건뿐이라 가장 흔한 하위 구간으로 둠 |
| Embarked | 명목 | S 1, C 2, Q 3 | 1(S): 최빈값, train에 2건뿐 |

- 구간 경계(13, 19, 40, 60 / 26, 8.6625)는 코드에 고정된 값이라 train에서 매번 계산하지 않는다. 따라서 MASTER 3.3의 "대체값은 학습 데이터에서만 계산" 규칙에 걸리지 않는다.
- MUST: train과 test는 같은 `to_features()`로 인코딩한다.
- MUST: 인코딩 결과에 NaN이 없어야 한다.

## 5. 전략 (MASTER 4.1 대응)

- 공통 파이프라인: `LearningStrategy.create_pipeline()`
  - 명목(Gender, Title, Embarked) → `OneHotEncoder(handle_unknown="ignore")`
  - 서열(Pclass, AgeGroup, FareBand) → `StandardScaler`
  - `sparse_threshold=0.0`: GaussianNB가 희소 행렬을 못 받기 때문
- 새 전략 틀:
  ```python
  class XxxStrategy(LearningStrategy):
      def __init__(self):
          super().__init__("Xxx")
      def create_model(self):
          return XxxClassifier(random_state=42)
  ```
- 등록된 전략 6개: DecisionTree, RandomForest, LogisticRegression, NaiveBayes, SVM, XGBoost
- `KnnStrategy`는 파일만 있고 서비스 목록에는 없다.

## 6. 채점 (MASTER 4.3, 5 대응)

- `StratifiedKFold(n_splits=5, shuffle=True, random_state=42)`, `scoring="accuracy"`, `error_score="raise"`
- 5개 조각 점수의 평균을 쓴다.

참고 점수 (2026-12-16, 교차검증 기준이며 Kaggle 점수 아님):

| 알고리즘 | 점수 |
|---|---|
| SVM | 0.8260 |
| XGBoost | 0.8159 |
| RandomForest | 0.8148 |
| LogisticRegression | 0.8137 |
| DecisionTree | 0.8059 |
| NaiveBayes | 0.6328 (기준선 수준, 개선 대상) |

## 7. 테스트

```powershell
cd C:\Users\hi\Documents\Solaude\backend   # backend 폴더 (배포와 같이 backend 폴더가 import 루트)
conda activate venv
python -m pytest spokes/workspace/titanic/tests/test_titanic.py -v
```

- 범위: 전처리 → 모델 선택 → 학습(채점) → 후처리(예측). 제출은 범위 밖이다.
- 확인 항목: train 891×6, test 418×6, 정답 0/1, NaN 없음 / 전략 미선택 시 6개 채점, 선택 시 그것만 / 모든 점수 0.62 초과 ~ 1.0 이하 / 예측 418개, 값 0/1 / 순서 위반 시 `RuntimeError`

## 8. 의존성
- `scikit-learn`, `pandas`, `xgboost-cpu`, `pytest` (`backend/requirements.txt`)
  - `xgboost` 대신 CPU 전용 `xgboost-cpu`를 쓴다. 리눅스에서 `xgboost`는 GPU 라이브러리(`nvidia-nccl`)를 함께 설치해 Vercel 함수 크기 제한(500MB)을 넘기 때문이다. import는 `xgboost` 그대로다.
- 설치: `conda activate venv` 후 `python -m pip install ...`

## 9. MASTER 규칙 대비 아직 없는 것

지금 코드에 없어서 추가를 검토할 항목이다. 구현은 사용자 요청이 있을 때만 한다.

| MASTER 항목 | 현재 상태 |
|---|---|
| 3.2 데이터 검증 | 컬럼·타입·중복·스키마 검증 단계가 따로 없다 (읽고 바로 인코딩) |
| 2. 최종 테스트 데이터 분리 | train을 교차검증에만 쓰고, 따로 떼어 둔 검증 세트는 없다 |
| 2. 하이퍼파라미터 튜닝 | 없다 (모든 모델이 기본값) |
| 5. 점수 흩어짐 | 평균만 쓰고 표준편차는 보지 않는다 |
| 6. 모델 저장 | 없다 (예측할 때마다 다시 학습) |
| 6. 예측 결과 형식 검사 | 테스트에서만 확인하고, 서비스 코드에는 검사가 없다 |
