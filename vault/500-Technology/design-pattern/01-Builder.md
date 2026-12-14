---
number: 01
pattern: Builder
category: 생성
page: 97
tags: [design-pattern, gof, 생성]
---

# 01. Builder (빌더)

> 분류: **생성 패턴** · 원서 p.97

## 의도 (Intent)

> Separate the construction of a complex object from its representation so that the same construction process can create different representations.

복잡한 객체의 생성 과정과 표현 방법을 분리해, 같은 생성 과정으로 서로 다른 표현을 만들 수 있게 한다.

## 한 줄 비유

햄버거 주문: '빵 → 패티 → 채소 → 소스' 순서는 같아도 어떤 재료를 넣느냐에 따라 다른 버거가 나온다.

## 언제 쓰나 (Applicability)

- 복잡한 객체를 만드는 알고리즘이 그 부품과 조립 방식에 독립적이어야 할 때
- 같은 생성 과정에서 서로 다른 표현을 만들어야 할 때

## 구성 요소 (Participants)

- Builder: 부품 생성 인터페이스
- ConcreteBuilder: 부품을 만들고 조립, 결과물을 돌려줌
- Director: Builder를 이용해 생성 순서를 지휘
- Product: 만들어지는 복잡한 객체

## 장점과 단점 (Consequences)

**장점**
- 제품의 내부 표현을 바꾸기 쉬움
- 생성 코드와 표현 코드를 분리
- 생성 과정을 단계별로 세밀하게 제어

**단점**
- 제품마다 ConcreteBuilder가 필요해 클래스 수가 늘어남

## 파이썬 예제

```python
class Burger:
    def __init__(self):
        self.parts: list[str] = []

class BurgerBuilder:
    def __init__(self):
        self.burger = Burger()
    def add_patty(self, kind: str):
        self.burger.parts.append(kind); return self
    def add_sauce(self, kind: str):
        self.burger.parts.append(kind); return self
    def build(self) -> Burger:
        return self.burger

burger = BurgerBuilder().add_patty("소고기").add_sauce("불고기").build()
print(burger.parts)  # ['소고기', '불고기']
```

## 관련 패턴

- [[00-Abstract-Factory|Abstract Factory]]: 둘 다 복잡한 객체를 만들지만, 빌더는 단계별 생성에 집중하고 마지막에 결과를 돌려줌
- [[07-Composite|Composite]]: 빌더가 자주 만드는 결과물
