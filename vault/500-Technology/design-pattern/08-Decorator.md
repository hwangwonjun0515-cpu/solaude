---
number: 08
pattern: Decorator
category: 구조
page: 175
tags: [design-pattern, gof, 구조]
---

# 08. Decorator (데코레이터)

> 분류: **구조 패턴** · 원서 p.175

## 의도 (Intent)

> Attach additional responsibilities to an object dynamically. Decorators provide a flexible alternative to subclassing for extending functionality.

객체에 추가 책임을 동적으로 덧붙인다. 기능 확장을 위해 서브클래스를 만드는 것보다 유연한 대안이다.

## 한 줄 비유

커피 주문: 아메리카노에 샷 추가, 시럽 추가를 원하는 만큼 감싸듯 얹는다.

## 언제 쓰나 (Applicability)

- 다른 객체에 영향 없이 개별 객체에 동적·투명하게 책임을 추가할 때
- 나중에 철회할 수 있는 책임일 때
- 서브클래스로 확장하면 조합이 폭발할 때

## 구성 요소 (Participants)

- Component: 공통 인터페이스
- ConcreteComponent: 기본 객체
- Decorator: Component 참조를 보관하고 같은 인터페이스를 따름
- ConcreteDecorator: 책임을 추가

## 장점과 단점 (Consequences)

**장점**
- 상속보다 유연함(실행 중 추가·제거)
- 필요한 기능만 골라 조합

**단점**
- 작은 객체가 많이 생김
- 데코레이터와 원본 객체는 같은 객체가 아님(동일성 비교 주의)

## 파이썬 예제

```python
class Coffee:
    def cost(self) -> int: return 3000

class ShotDecorator:
    def __init__(self, inner):
        self.inner = inner
    def cost(self) -> int: return self.inner.cost() + 500

class SyrupDecorator:
    def __init__(self, inner):
        self.inner = inner
    def cost(self) -> int: return self.inner.cost() + 300

print(SyrupDecorator(ShotDecorator(Coffee())).cost())  # 3800
```

## 관련 패턴

- [[05-Adapter|Adapter]]: 어댑터는 인터페이스를 바꾸고, 데코레이터는 책임만 바꿈
- [[07-Composite|Composite]]: 자식이 하나뿐인 컴포지트로 볼 수 있음
- [[20-Strategy|Strategy]]: 데코레이터는 겉(skin)을, 전략은 속(guts)을 바꿈
