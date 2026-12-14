---
number: 02
pattern: Factory Method
category: 생성
page: 107
tags: [design-pattern, gof, 생성]
---

# 02. Factory Method (팩토리 메서드)

> 분류: **생성 패턴** · 원서 p.107

## 의도 (Intent)

> Define an interface for creating an object, but let subclasses decide which class to instantiate. Factory Method lets a class defer instantiation to subclasses.

객체 생성 인터페이스는 정의하되, 어떤 클래스의 인스턴스를 만들지는 서브클래스가 결정하게 한다. 인스턴스 생성을 서브클래스로 미룬다.

## 한 줄 비유

물류 회사: '배송 수단 만들기'라는 절차는 같지만 육상 물류는 트럭, 해상 물류는 배를 만든다.

## 언제 쓰나 (Applicability)

- 생성할 객체의 클래스를 미리 알 수 없을 때
- 생성할 객체를 서브클래스가 지정하게 하고 싶을 때
- 생성 책임을 여러 보조 서브클래스 중 하나에 위임하고, 어느 쪽이 맡았는지 한곳에 모으고 싶을 때

## 구성 요소 (Participants)

- Product: 생성될 객체의 인터페이스
- ConcreteProduct: 실제 객체
- Creator: 팩토리 메서드를 선언
- ConcreteCreator: 팩토리 메서드를 재정의해 ConcreteProduct를 반환

## 장점과 단점 (Consequences)

**장점**
- 클라이언트 코드가 구체 클래스에 묶이지 않음
- 서브클래스에 확장 지점(hook)을 제공
- 병렬 클래스 계층을 연결

**단점**
- 제품 하나를 바꾸려고 Creator 서브클래스를 만들어야 할 수 있음

## 파이썬 예제

```python
from abc import ABC, abstractmethod

class Transport(ABC):
    @abstractmethod
    def deliver(self) -> str: ...

class Truck(Transport):
    def deliver(self) -> str: return "도로로 배송"

class Ship(Transport):
    def deliver(self) -> str: return "바다로 배송"

class Logistics(ABC):
    @abstractmethod
    def create_transport(self) -> Transport: ...   # 팩토리 메서드
    def plan_delivery(self) -> str:
        return self.create_transport().deliver()

class SeaLogistics(Logistics):
    def create_transport(self) -> Transport: return Ship()

print(SeaLogistics().plan_delivery())  # 바다로 배송
```

## 관련 패턴

- [[00-Abstract-Factory|Abstract Factory]]: 팩토리 메서드로 자주 구현됨
- [[21-Template-Method|Template Method]]: 팩토리 메서드는 보통 템플릿 메서드 안에서 호출됨
- [[03-Prototype|Prototype]]: 프로토타입은 Creator 서브클래스가 필요 없지만 초기화 연산이 필요
