---
number: 21
pattern: Template Method
category: 행위
page: 325
tags: [design-pattern, gof, 행위]
---

# 21. Template Method (템플릿 메서드)

> 분류: **행위 패턴** · 원서 p.325

## 의도 (Intent)

> Define the skeleton of an algorithm in an operation, deferring some steps to subclasses. Template Method lets subclasses redefine certain steps of an algorithm without changing the algorithm's structure.

연산 안에 알고리즘의 뼈대를 정의하고, 일부 단계는 서브클래스로 미룬다. 알고리즘 구조는 바꾸지 않고 특정 단계만 서브클래스가 재정의하게 한다.

## 한 줄 비유

라면 끓이기 레시피: '물 끓이기 → 면 넣기 → 토핑 넣기' 순서는 고정, 토핑만 집집마다 다르다.

## 언제 쓰나 (Applicability)

- 알고리즘의 변하지 않는 부분은 한 번만 구현하고, 변하는 부분은 서브클래스에 맡기고 싶을 때
- 서브클래스들의 공통 동작을 한 클래스로 모아 중복을 피하고 싶을 때
- 서브클래스 확장 지점(hook)을 제어하고 싶을 때

## 구성 요소 (Participants)

- AbstractClass: 템플릿 메서드(뼈대)와 기본 연산(추상 단계) 정의
- ConcreteClass: 기본 연산을 구현

## 장점과 단점 (Consequences)

**장점**
- 코드 재사용의 기본 기법(라이브러리 클래스에서 특히 중요)
- '할리우드 원칙(우리가 너를 부를게)'으로 제어 구조 역전

**단점**
- 뼈대가 고정돼 유연성이 떨어짐
- 어떤 연산을 재정의해야 하는지 문서화가 필요

## 파이썬 예제

```python
from abc import ABC, abstractmethod

class Ramen(ABC):
    def cook(self) -> list[str]:        # 템플릿 메서드: 순서 고정
        return ["물 끓이기", "면 넣기", self.topping()]
    @abstractmethod
    def topping(self) -> str: ...

class CheeseRamen(Ramen):
    def topping(self) -> str: return "치즈"

print(CheeseRamen().cook())
```

## 관련 패턴

- [[02-Factory-Method|Factory Method]]: 템플릿 메서드 안에서 자주 호출됨
- [[20-Strategy|Strategy]]: 템플릿 메서드는 상속으로 일부를, 전략은 위임으로 전체를 바꿈
