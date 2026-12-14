---
number: 00
pattern: Abstract Factory
category: 생성
page: 87
tags: [design-pattern, gof, 생성]
---

# 00. Abstract Factory (추상 팩토리)

> 분류: **생성 패턴** · 원서 p.87

## 의도 (Intent)

> Provide an interface for creating families of related or dependent objects without specifying their concrete classes.

서로 관련되거나 의존하는 객체들의 '제품군'을, 구체 클래스를 지정하지 않고 생성할 수 있는 인터페이스를 제공한다.

## 한 줄 비유

가구 매장의 '모던 세트'와 '클래식 세트': 세트를 고르면 의자·소파·탁자가 같은 스타일로 맞춰 나온다.

## 언제 쓰나 (Applicability)

- 시스템이 제품을 어떻게 만들고 조합하는지와 무관해야 할 때
- 여러 제품군 중 하나를 골라 시스템을 설정해야 할 때
- 함께 쓰도록 설계된 제품들을 반드시 같이 써야 한다는 제약을 지켜야 할 때
- 구현은 숨기고 인터페이스만 공개하는 제품 라이브러리를 만들 때

## 구성 요소 (Participants)

- AbstractFactory: 제품 생성 연산의 인터페이스
- ConcreteFactory: 한 제품군의 구체 제품을 생성
- AbstractProduct: 제품 종류별 인터페이스
- ConcreteProduct: 실제 제품
- Client: 추상 인터페이스만 사용

## 장점과 단점 (Consequences)

**장점**
- 구체 클래스를 클라이언트에서 분리
- 제품군 교체가 쉬움(팩토리만 바꾸면 됨)
- 제품 간 일관성 보장

**단점**
- 새로운 '종류'의 제품 추가가 어려움(모든 팩토리 인터페이스 수정 필요)

## 파이썬 예제

```python
from abc import ABC, abstractmethod

class Button(ABC):
    @abstractmethod
    def render(self) -> str: ...

class LightButton(Button):
    def render(self) -> str: return "흰 버튼"

class DarkButton(Button):
    def render(self) -> str: return "검은 버튼"

class ThemeFactory(ABC):
    @abstractmethod
    def create_button(self) -> Button: ...

class LightThemeFactory(ThemeFactory):
    def create_button(self) -> Button: return LightButton()

class DarkThemeFactory(ThemeFactory):
    def create_button(self) -> Button: return DarkButton()

def build_ui(factory: ThemeFactory) -> str:
    return factory.create_button().render()

print(build_ui(DarkThemeFactory()))  # 검은 버튼
```

## 관련 패턴

- [[02-Factory-Method|Factory Method]]: 추상 팩토리의 생성 연산은 보통 팩토리 메서드로 구현
- [[03-Prototype|Prototype]]: 프로토타입으로 구현할 수도 있음
- [[04-Singleton|Singleton]]: 구체 팩토리는 보통 하나면 충분
