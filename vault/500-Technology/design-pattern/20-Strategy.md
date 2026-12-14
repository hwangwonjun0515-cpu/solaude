---
number: 20
pattern: Strategy
category: 행위
page: 315
tags: [design-pattern, gof, 행위]
---

# 20. Strategy (스트래티지(전략))

> 분류: **행위 패턴** · 원서 p.315

## 의도 (Intent)

> Define a family of algorithms, encapsulate each one, and make them interchangeable. Strategy lets the algorithm vary independently from clients that use it.

알고리즘 군을 정의하고 각각을 캡슐화해 서로 바꿔 쓸 수 있게 한다. 알고리즘을 사용하는 클라이언트와 독립적으로 알고리즘을 바꿀 수 있다.

## 한 줄 비유

내비게이션 경로: 최단 거리·최소 시간·무료 도로 중 하나를 골라 같은 '길 찾기'에 꽂는다.

## 언제 쓰나 (Applicability)

- 행동만 다른 관련 클래스가 많을 때
- 알고리즘의 여러 변형이 필요할 때
- 클라이언트가 몰라야 할 데이터를 알고리즘이 쓸 때
- 행동이 여러 조건문으로 갈라져 있을 때

## 구성 요소 (Participants)

- Strategy: 알고리즘 공통 인터페이스
- ConcreteStrategy: 알고리즘 구현
- Context: Strategy 참조를 보관하고 사용

## 장점과 단점 (Consequences)

**장점**
- 관련 알고리즘을 군으로 묶음
- 서브클래싱의 대안
- 조건문 제거
- 같은 행동의 다른 구현을 고를 수 있음

**단점**
- 클라이언트가 전략들의 차이를 알아야 함
- 전략과 Context 사이 통신 비용
- 객체 수 증가

## 파이썬 예제

```python
from abc import ABC, abstractmethod

class SurvivalStrategy(ABC):            # backend/titanic/model/survival_strategy.py 참고
    @abstractmethod
    def predict(self, age: float) -> int: ...

class ChildFirst(SurvivalStrategy):
    def predict(self, age: float) -> int: return 1 if age < 13 else 0

class AllDie(SurvivalStrategy):
    def predict(self, age: float) -> int: return 0

class Predictor:                        # Context
    def __init__(self, strategy: SurvivalStrategy): self.strategy = strategy
    def run(self, age: float) -> int: return self.strategy.predict(age)

print(Predictor(ChildFirst()).run(8))  # 1
```

## 관련 패턴

- [[10-Flyweight|Flyweight]]: 전략 객체는 좋은 플라이웨이트
- [[21-Template-Method|Template Method]]: 템플릿 메서드는 상속으로 일부를, 전략은 위임으로 전체 알고리즘을 바꿈
- [[19-State|State]]: 구조는 비슷하지만 목적이 다름
