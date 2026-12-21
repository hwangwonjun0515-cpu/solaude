import csv
import logging
import math
import re
import statistics
from pathlib import Path

from ...domain.entities.titanic_model import TitanicModel

logger = logging.getLogger(__name__)

TRAIN_CSV = Path(__file__).resolve().parent.parent / "data" / "train.csv"
TEST_CSV = Path(__file__).resolve().parent.parent / "data" / "test.csv"

# 피처별 사람이 정한 정보: 한글 이름, 척도, 사용 여부 기본값(추천 선택), 처리 방법 선택지
# 체크한 열은 결과에 반드시 남는다: 첫 번째 선택지는 항상 "유지"(원본 값 그대로)이고 기본값이다
# 열을 빼고 싶으면 체크를 해제한다 (그래서 "열 삭제" 선택지는 두지 않음)
# 데이터 타입·결측치·이상치는 train.csv에서 직접 계산한다 (get_features)
KEEP = ("keep", "유지")
FEATURE_DEFINITIONS = [
    {"name": "passenger_id", "column": "PassengerId", "label": "승객 번호", "scale": "nominal", "is_used": False,
     "treatment_options": [KEEP]},
    {"name": "survived", "column": "Survived", "label": "생존 여부", "scale": "nominal", "is_used": True, "is_target": True,
     "treatment_options": [("target", "정답 컬럼")]},
    {"name": "pclass", "column": "Pclass", "label": "객실 등급", "scale": "ordinal", "is_used": True,
     "treatment_options": [KEEP, ("one_hot", "원-핫 인코딩")]},
    {"name": "name", "column": "Name", "label": "이름", "scale": "nominal", "is_used": False,
     "treatment_options": [KEEP, ("extract_title", "호칭 추출 (Mr·Mrs·Miss·Master)")]},
    {"name": "gender", "column": "Sex", "label": "성별", "scale": "nominal", "is_used": True,
     "treatment_options": [KEEP, ("label_encode", "숫자 인코딩 (male 1, female 2)"), ("one_hot", "원-핫 인코딩")]},
    {"name": "age", "column": "Age", "label": "나이", "scale": "ratio", "is_used": True,
     "treatment_options": [KEEP, ("title_median_then_bin", "호칭별 중앙값 대체 후 5구간화"),
                           ("median_then_bin", "전체 중앙값 대체 후 5구간화"),
                           ("mean_fill", "평균 대체"), ("drop_row", "결측 행 삭제")]},
    {"name": "sib_sp", "column": "SibSp", "label": "형제자매·배우자 수", "scale": "ratio", "is_used": True,
     "treatment_options": [KEEP, ("family_size", "가족 수로 합치기 (SibSp + Parch + 1)"),
                           ("clip_outlier", "이상치 상한으로 자르기")]},
    {"name": "parch", "column": "Parch", "label": "부모·자녀 수", "scale": "ratio", "is_used": True,
     "treatment_options": [KEEP, ("family_size", "가족 수로 합치기 (SibSp + Parch + 1)"),
                           ("clip_outlier", "이상치 상한으로 자르기")]},
    {"name": "ticket", "column": "Ticket", "label": "티켓 번호", "scale": "nominal", "is_used": False,
     "treatment_options": [KEEP, ("extract_prefix", "티켓 접두어 추출")]},
    {"name": "fare", "column": "Fare", "label": "운임", "scale": "ratio", "is_used": True,
     "treatment_options": [KEEP, ("bin_3", "3구간화 (상·중·하)"), ("log_transform", "로그 변환"),
                           ("clip_outlier", "이상치 상한으로 자르기")]},
    {"name": "cabin", "column": "Cabin", "label": "객실 번호", "scale": "nominal", "is_used": False,
     "treatment_options": [KEEP, ("has_cabin", "객실 유무로 변환"), ("extract_deck", "갑판(첫 글자) 추출")]},
    {"name": "embarked", "column": "Embarked", "label": "탑승 항구", "scale": "nominal", "is_used": True,
     "treatment_options": [KEEP, ("mode_then_encode", "최빈값(S) 대체 후 숫자 인코딩"), ("one_hot", "원-핫 인코딩")]},
]

# 새로 생기는 열이 어느 원본 열에서 왔는지: 채운 결측값을 셀 때 원본이 비어 있었는지 확인하는 데 씀
SOURCE_OF_NEW_COLUMN = {
    "has_cabin": "cabin", "deck": "cabin",
    "embarked_S": "embarked", "embarked_C": "embarked", "embarked_Q": "embarked",
}

# 처리로 새로 생기는 열의 한글 이름과 csv 스타일 영어 이름 (원본 열은 FEATURE_DEFINITIONS의 label·column을 씀)
RESULT_COLUMN_NAMES = {
    "title": ("호칭", "Title"), "family_size": ("가족 수", "FamilySize"), "ticket_prefix": ("티켓 접두어", "TicketPrefix"),
    "has_cabin": ("객실 유무", "HasCabin"), "deck": ("갑판", "Deck"),
    "pclass_1": ("1등석 여부", "Pclass_1"), "pclass_2": ("2등석 여부", "Pclass_2"), "pclass_3": ("3등석 여부", "Pclass_3"),
    "gender_male": ("남성 여부", "Sex_male"), "gender_female": ("여성 여부", "Sex_female"),
    "embarked_S": ("S 항구 여부", "Embarked_S"), "embarked_C": ("C 항구 여부", "Embarked_C"), "embarked_Q": ("Q 항구 여부", "Embarked_Q"),
}


# 파생 피처: 원본 열을 조합해 새로 만드는 피처 (연습용 선택, 기본은 모두 미사용)
# 처리 방법이 하나뿐이면 고정 방법, 여러 개면 사람이 셀렉트로 고름
DERIVED_FEATURE_DEFINITIONS = [
    {"name": "title", "column": "Title", "label": "호칭", "data_type": "text", "scale": "nominal",
     "treatment_options": [("group_rare", "주요 호칭만 남기고 나머지는 Rare로 묶기"), ("keep", "모든 호칭 그대로 사용"),
                           ("one_hot", "원-핫 인코딩")]},
    {"name": "age_band", "column": "AgeBand", "label": "나이대", "data_type": "text", "scale": "ordinal",
     "treatment_options": [("bin_5", "5구간 (유아·청소년·청년·중년·노년)"), ("bin_decade", "10살 단위 구간")]},
    {"name": "fare_band", "column": "FareBand", "label": "운임 밴드", "data_type": "text", "scale": "ordinal",
     "treatment_options": [("bin_3", "3구간 (상·중·하)"), ("quartile", "4분위 구간")]},
    {"name": "family_size", "column": "FamilySize", "label": "가족 수", "data_type": "integer", "scale": "ratio",
     "treatment_options": [("sum_family", "가족 수 합산")]},
    {"name": "is_alone", "column": "IsAlone", "label": "단독 탑승 여부", "data_type": "integer", "scale": "nominal",
     "treatment_options": [("flag_alone", "단독 탑승 구분")]},
    {"name": "deck", "column": "Deck", "label": "갑판", "data_type": "text", "scale": "nominal",
     "treatment_options": [("cabin_first_letter", "객실 첫 문자 추출")]},
    {"name": "ticket_group_size", "column": "TicketGroupSize", "label": "동일 승차권 인원수", "data_type": "integer", "scale": "ratio",
     "treatment_options": [("count_by_ticket", "승차권별 집계")]},
    {"name": "fare_per_person", "column": "FarePerPerson", "label": "1인당 추정 운임", "data_type": "float", "scale": "ratio",
     "treatment_options": [("split_fare", "인원별 운임 배분")]},
]

# 척도로 범주형/수치형을 나눔: 명목·순서는 범주형, 비율은 수치형
VARIABLE_KINDS = {"nominal": "categorical", "ordinal": "categorical", "ratio": "numerical"}


class ExtractService:

    def __init__(self):
        pass

    def extract_train_data(self):
        with TRAIN_CSV.open(encoding="utf-8", newline="") as file:
            train_data = list(csv.DictReader(file))
        logger.info("train.csv 데이터 개수: %d", len(train_data))
        return train_data

    def extract_test_data(self):
        with TEST_CSV.open(encoding="utf-8", newline="") as file:
            test_data = list(csv.DictReader(file))
        logger.info("test.csv 데이터 개수: %d", len(test_data))
        return test_data

    def get_stats(self):
        train_data = self.extract_train_data()
        test_data = self.extract_test_data()
        survivor_count = sum(1 for passenger in train_data if passenger["Survived"] == "1")
        # 키 이름은 프론트(survival-stats.tsx의 DATA_SUMMARY key)와 반드시 같아야 한다
        stats = {
            "count": len(train_data),
            "test_count": len(test_data),
            "survivor_count": survivor_count,
            "survival_rate": round(survivor_count / len(train_data) * 100, 2),
        }
        logger.info("타이타닉 통계: %s", stats)
        return stats

    def detect_data_type(self, values):
        # 결측이 아닌 값으로 판단: 모두 정수면 integer, 실수면 float, 종류가 10개 이하면 categorical, 그 외 text
        try:
            numbers = [float(value) for value in values]
        except ValueError:
            return "categorical" if len(set(values)) <= 10 else "text"
        return "integer" if all(number.is_integer() for number in numbers) and all("." not in value for value in values) else "float"

    def find_outliers(self, values):
        # IQR 규칙: Q1 − 1.5 × IQR 보다 작거나 Q3 + 1.5 × IQR 보다 크면 이상치 후보
        numbers = [float(value) for value in values]
        q1, _, q3 = statistics.quantiles(numbers, n=4, method="inclusive")
        iqr = q3 - q1
        lower_bound = q1 - 1.5 * iqr
        upper_bound = q3 + 1.5 * iqr
        outlier_count = sum(1 for number in numbers if number < lower_bound or number > upper_bound)
        return outlier_count, round(lower_bound, 2), round(upper_bound, 2)

    def get_features(self):
        # 피처 엔지니어링 표: train.csv 전체로 데이터 타입·결측치·이상치를 계산해 피처 정의와 합친다
        train_data = self.extract_train_data()
        features = []
        for definition in FEATURE_DEFINITIONS:
            column_values = [passenger[definition["column"]] for passenger in train_data]
            present_values = [value for value in column_values if value != ""]
            missing_count = len(column_values) - len(present_values)
            data_type = self.detect_data_type(present_values)
            outlier_count, lower_bound, upper_bound = None, None, None
            if definition["scale"] == "ratio" and data_type in ("integer", "float"):
                outlier_count, lower_bound, upper_bound = self.find_outliers(present_values)
            treatment_options = [{"value": value, "label": label} for value, label in definition["treatment_options"]]
            features.append({
                "group": "original",
                "is_target": definition.get("is_target", False),
                "name": definition["name"],
                "column": definition["column"],
                "label": definition["label"],
                "data_type": data_type,
                "scale": definition["scale"],
                "variable_kind": VARIABLE_KINDS[definition["scale"]],
                "missing_count": missing_count,
                "missing_rate": round(missing_count / len(column_values) * 100, 2),
                "outlier_count": outlier_count,
                "lower_bound": lower_bound,
                "upper_bound": upper_bound,
                "is_used": definition["is_used"],
                "treatment_options": treatment_options,
                "default_treatment": treatment_options[0]["value"],
            })
        for definition in DERIVED_FEATURE_DEFINITIONS:
            treatment_options = [{"value": value, "label": label} for value, label in definition["treatment_options"]]
            features.append({
                "group": "derived",
                "is_target": False,
                "name": definition["name"],
                "column": definition["column"],
                "label": definition["label"],
                "data_type": definition["data_type"],
                "scale": definition["scale"],
                "variable_kind": VARIABLE_KINDS[definition["scale"]],
                "missing_count": None,
                "missing_rate": None,
                "outlier_count": None,
                "lower_bound": None,
                "upper_bound": None,
                "is_used": False,
                "treatment_options": treatment_options,
                # 방법이 하나면 그것으로 고정, 여러 개면 사람이 고르도록 비워 둠
                "default_treatment": treatment_options[0]["value"] if len(treatment_options) == 1 else None,
            })
        logger.info("타이타닉 피처 %d개 진단 완료", len(features))
        return features

    def get_train_page(self, column, keyword, page, page_size):
        # train.csv 원본 보기: column이 "all"이면 모든 열에서, 아니면 그 열에서 keyword(대소문자 무시)를 포함하는 행만 고른다
        names = {definition["name"]: definition["column"] for definition in FEATURE_DEFINITIONS}
        if column != "all" and column not in names:
            raise ValueError(f"알 수 없는 열입니다: {column}")
        search_columns = list(names.values()) if column == "all" else [names[column]]
        needle = keyword.strip().lower()
        matched = [
            row for row in self.extract_train_data()
            if not needle or any(needle in row[csv_column].lower() for csv_column in search_columns)
        ]
        page_count = max(1, math.ceil(len(matched) / page_size))
        page = min(page, page_count)
        rows = [
            {name: row[csv_column] or None for name, csv_column in names.items()}
            for row in matched[(page - 1) * page_size: page * page_size]
        ]
        return {
            "total_count": len(matched),
            "page": page,
            "page_count": page_count,
            "columns": [
                {"name": definition["name"], "label": definition["label"], "source_column": definition["column"]}
                for definition in FEATURE_DEFINITIONS
            ],
            "rows": rows,
        }

    def to_passenger(self, row):
        # csv 한 줄(모두 문자열)을 TitanicModel 객체로: 빈 칸은 None
        return TitanicModel(
            passenger_id=int(row["PassengerId"]),
            survived=int(row["Survived"]),
            pclass=int(row["Pclass"]),
            name=row["Name"],
            gender=row["Sex"],
            age=float(row["Age"]) if row["Age"] else None,
            sib_sp=int(row["SibSp"]),
            parch=int(row["Parch"]),
            ticket=row["Ticket"],
            fare=float(row["Fare"]) if row["Fare"] else None,
            cabin=row["Cabin"] or None,
            embarked=row["Embarked"] or None,
        )

    def extract_title(self, name):
        # "Braund, Mr. Owen Harris" → "Mr"
        match = re.search(r",\s*([^.]+)\.", name)
        return match.group(1).strip() if match else "Unknown"

    def apply_preprocess(self, selections):
        # 사람이 고른 원본 피처와 처리 방법을 train.csv 전체에 적용한다
        # 잘못된 피처나 처리 방법이 오면 ValueError로 거절한다 (라우터가 400으로 바꿈)
        definitions = {definition["name"]: definition for definition in FEATURE_DEFINITIONS}
        chosen = {}
        for selection in selections:
            definition = definitions.get(selection.name)
            if definition is None:
                raise ValueError(f"알 수 없는 피처입니다: {selection.name}")
            if selection.treatment not in [value for value, _ in definition["treatment_options"]]:
                raise ValueError(f"{definition['label']}에 쓸 수 없는 처리 방법입니다: {selection.treatment}")
            if not definition.get("is_target", False):  # 정답 컬럼은 결과에 항상 들어가므로 고를 대상이 아님
                chosen[selection.name] = selection.treatment
        if not chosen:
            raise ValueError("사용할 피처를 하나 이상 선택하세요.")

        passengers = [self.to_passenger(row) for row in self.extract_train_data()]
        total_count = len(passengers)

        # 나이 결측 처리에 쓸 값: 전체 중앙값·평균, 호칭별 중앙값
        ages = [passenger.age for passenger in passengers if passenger.age is not None]
        median_age = statistics.median(ages)
        mean_age = statistics.mean(ages)
        ages_by_title = {}
        for passenger in passengers:
            if passenger.age is not None:
                ages_by_title.setdefault(self.extract_title(passenger.name), []).append(passenger.age)
        median_age_by_title = {title: statistics.median(values) for title, values in ages_by_title.items()}

        if chosen.get("age") == "drop_row":
            passengers = [passenger for passenger in passengers if passenger.age is not None]

        # 이상치 상한으로 자르기에 쓸 경계값 (진단 표와 같은 IQR 규칙)
        upper_bounds = {}
        for name, column in (("sib_sp", "sib_sp"), ("parch", "parch"), ("fare", "fare")):
            if chosen.get(name) == "clip_outlier":
                _, _, upper_bounds[name] = self.find_outliers([str(getattr(passenger, column)) for passenger in passengers])

        rows = []
        changed_columns_by_row = []
        filled_missing_count = 0
        for passenger in passengers:
            # 바뀐 칸을 찾기 위해 처리 전 원본 값을 먼저 기억해 둔다 (같은 열 키끼리 비교)
            original_values = {
                "passenger_id": passenger.passenger_id, "pclass": passenger.pclass, "gender": passenger.gender,
                "age": passenger.age, "sib_sp": passenger.sib_sp, "parch": passenger.parch,
                "fare": passenger.fare, "embarked": passenger.embarked, "name": passenger.name,
                "ticket": passenger.ticket, "cabin": passenger.cabin, "survived": passenger.survived,
            }
            title = self.extract_title(passenger.name)
            row = {}
            for definition in FEATURE_DEFINITIONS:
                name = definition["name"]
                if definition.get("is_target", False):
                    row["survived"] = passenger.survived
                    continue
                if name not in chosen:
                    continue
                treatment = chosen[name]
                if name == "passenger_id":
                    row["passenger_id"] = passenger.passenger_id
                elif name == "pclass":
                    if treatment == "one_hot":
                        for pclass in (1, 2, 3):
                            row[f"pclass_{pclass}"] = int(passenger.pclass == pclass)
                    else:
                        row["pclass"] = passenger.pclass
                elif name == "name":
                    if treatment == "extract_title":
                        row["title"] = title
                    else:
                        row["name"] = passenger.name
                elif name == "gender":
                    if treatment == "one_hot":
                        row["gender_male"] = int(passenger.gender == "male")
                        row["gender_female"] = int(passenger.gender == "female")
                    elif treatment == "label_encode":
                        row["gender"] = passenger.encode_gender()
                    else:
                        row["gender"] = passenger.gender
                elif name == "age":
                    if treatment == "title_median_then_bin":
                        passenger.age = passenger.age if passenger.age is not None else median_age_by_title.get(title, median_age)
                        row["age"] = passenger.encode_age()
                    elif treatment == "median_then_bin":
                        passenger.age = passenger.age if passenger.age is not None else median_age
                        row["age"] = passenger.encode_age()
                    elif treatment == "mean_fill" and passenger.age is None:
                        row["age"] = round(mean_age, 1)  # 평균 대체: 빈 나이만 채우고 있는 나이는 그대로 둠
                    elif passenger.age is not None and passenger.age.is_integer():
                        row["age"] = int(passenger.age)  # 유지·평균 대체의 기존 값: csv처럼 22.0이 아니라 22로
                    else:
                        row["age"] = passenger.age
                elif name in ("sib_sp", "parch"):
                    if treatment == "family_size":
                        row["family_size"] = passenger.sib_sp + passenger.parch + 1
                    else:
                        value = getattr(passenger, name)
                        row[name] = min(value, upper_bounds[name]) if treatment == "clip_outlier" else value
                elif name == "ticket":
                    if treatment == "extract_prefix":
                        prefix = re.sub(r"[\d\s./]", "", passenger.ticket)
                        row["ticket_prefix"] = prefix or "NONE"
                    else:
                        row["ticket"] = passenger.ticket
                elif name == "fare":
                    if treatment == "bin_3":
                        row["fare"] = passenger.encode_fare()
                    elif treatment == "log_transform":
                        row["fare"] = round(math.log1p(passenger.fare), 3) if passenger.fare is not None else None
                    elif treatment == "keep":
                        row["fare"] = passenger.fare
                    else:
                        row["fare"] = min(passenger.fare, upper_bounds["fare"]) if passenger.fare is not None else None
                elif name == "cabin":
                    if treatment == "has_cabin":
                        row["has_cabin"] = int(passenger.cabin is not None)
                    elif treatment == "extract_deck":
                        row["deck"] = passenger.cabin[0] if passenger.cabin else "U"
                    else:
                        row["cabin"] = passenger.cabin
                elif name == "embarked":
                    if treatment == "one_hot":
                        port = passenger.embarked or "S"
                        for code in ("S", "C", "Q"):
                            row[f"embarked_{code}"] = int(port == code)
                    elif treatment == "mode_then_encode":
                        row["embarked"] = passenger.encode_embarked()
                    else:
                        row["embarked"] = passenger.embarked
            rows.append(row)
            # 채운 결측값: 원본 열이 비어 있었는데 처리 후 값이 생긴 경우 (원본 열 하나당 한 번만 셈)
            filled_sources = {
                SOURCE_OF_NEW_COLUMN.get(key, key) for key, value in row.items()
                if value is not None and original_values.get(SOURCE_OF_NEW_COLUMN.get(key, key), 0) is None
            }
            filled_missing_count += len(filled_sources)
            changed_columns_by_row.append(
                [key for key, value in row.items() if key in original_values and value != original_values[key]]
            )

        # 결과 열 이름표: 행에 들어간 순서(원본 csv 열 순서)대로 한글 이름과 csv 스타일 영어 이름
        names_by_key = {definition["name"]: (definition["label"], definition["column"]) for definition in FEATURE_DEFINITIONS}
        names_by_key.update(RESULT_COLUMN_NAMES)
        columns = [
            {"name": key, "label": names_by_key[key][0], "source_column": names_by_key[key][1]}
            for key in (rows[0] if rows else {"survived": None})
        ]

        missing_count = sum(1 for row in rows for value in row.values() if value is None)
        feature_count = sum(1 for definition in FEATURE_DEFINITIONS if not definition.get("is_target", False))
        result = {
            "before_row_count": total_count,
            "row_count": len(rows),
            "dropped_row_count": total_count - len(rows),
            "selected_feature_count": len(chosen),
            "excluded_feature_count": feature_count - len(chosen),
            "missing_count": missing_count,
            "filled_missing_count": filled_missing_count,
            "changed_row_count": sum(1 for changed in changed_columns_by_row if changed),
            "columns": columns,
            "rows": [{"values": row, "changed_columns": changed} for row, changed in zip(rows, changed_columns_by_row)],
        }
        logger.info("전처리 적용: 피처 %s → 열 %d개, 행 %d개", list(chosen), len(columns), len(rows))
        return result

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    data = ExtractService().extract_train_data()
    stats = ExtractService().get_stats()
