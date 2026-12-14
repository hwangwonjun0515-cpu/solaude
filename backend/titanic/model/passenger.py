
class Passenger:

    # train.csv 운임을 승객 수 기준으로 3등분한 경계값 (하위 1/3, 상위 1/3 지점)
    FARE_LOW_MAX = 8.6625
    FARE_MID_MAX = 26.0

    def __init__(
        self,
        passenger_id: int,
        survived: int,
        pclass: int,
        name: str,
        gender: str,
        age: float | None,
        sib_sp: int,
        parch: int,
        ticket: str,
        fare: float,
        cabin: str | None,
        embarked: str | None,
    ):
        self.passenger_id = passenger_id
        self.survived = survived
        self.pclass = pclass
        self.name = name
        self.gender = gender
        self.age = age
        self.sib_sp = sib_sp
        self.parch = parch
        self.ticket = ticket
        self.fare = fare
        self.cabin = cabin
        self.embarked = embarked

    def encode_gender(self) -> int:
        # 모델 학습용 숫자 인코딩: male → 1, female → 2
        if self.gender == "male":
            return 1
        if self.gender == "female":
            return 2
        raise ValueError(f"알 수 없는 성별 값: {self.gender}")

    def encode_embarked(self) -> int:
        # 모델 학습용 숫자 인코딩: S → 1, C → 2, Q → 3
        # 승선 항구가 비어 있으면 S 항구에서 몰래 승선한 것으로 보고 S(1)로 처리
        if self.embarked in ("S", None, ""):
            return 1
        if self.embarked == "C":
            return 2
        if self.embarked == "Q":
            return 3
        raise ValueError(f"알 수 없는 탑승 항구 값: {self.embarked}")

    def encode_fare(self) -> int:
        # 운임 3등분 인코딩: 상 → 1, 중 → 2, 하 → 3
        # 운임이 비어 있으면 몰래 승선한 것으로 보고 가장 싼 구간인 하(3)로 처리
        if self.fare is None:
            return 3
        if self.fare > self.FARE_MID_MAX:
            return 1
        if self.fare > self.FARE_LOW_MAX:
            return 2
        return 3

    def encode_age(self) -> int:
        # 나이 5구간 인코딩: 유아기(0~12) → 1, 청소년기(13~18) → 2, 청년(19~34) → 3, 중년(35~64) → 4, 노년(65~) → 5
        if self.age is None:
            raise ValueError("나이 값이 없습니다")
        if self.age < 13:
            return 1
        if self.age < 19:
            return 2
        if self.age < 35:
            return 3
        if self.age < 65:
            return 4
        return 5
