---
number: 09
pattern: Facade
category: 구조
page: 185
tags: [design-pattern, gof, 구조]
---

# 09. Facade (퍼사드)

> 분류: **구조 패턴** · 원서 p.185

## 의도 (Intent)

> Provide a unified interface to a set of interfaces in a subsystem. Facade defines a higher-level interface that makes the subsystem easier to use.

서브시스템의 여러 인터페이스에 대해 하나의 통합 인터페이스를 제공한다. 서브시스템을 쓰기 쉽게 하는 상위 인터페이스를 정의한다.

## 한 줄 비유

호텔 프런트 데스크: 청소·식당·택시를 각각 부르지 않고 프런트에 한 번만 말하면 된다.

## 언제 쓰나 (Applicability)

- 복잡한 서브시스템에 단순한 인터페이스를 제공하고 싶을 때
- 클라이언트와 구현 클래스 사이의 의존성이 많을 때
- 서브시스템을 계층으로 나누고 각 계층의 진입점을 정할 때

## 구성 요소 (Participants)

- Facade: 요청을 적절한 서브시스템 객체에 위임
- Subsystem classes: 실제 기능 구현, 퍼사드의 존재를 모름

## 장점과 단점 (Consequences)

**장점**
- 서브시스템 구성요소를 클라이언트에게서 감춤
- 결합도를 낮춤
- 필요하면 서브시스템 클래스를 직접 쓸 수도 있음

**단점**
- 퍼사드가 모든 일을 떠안는 '만능 객체'가 될 수 있음

## 파이썬 예제

```python
class Validator:
    def check(self, email: str) -> bool: return "@" in email

class Repository:
    def save(self, email: str) -> str: return f"{email} 저장"

class SignupFacade:
    def __init__(self):
        self.validator = Validator()
        self.repository = Repository()
    def signup(self, email: str) -> str:
        if not self.validator.check(email):
            raise ValueError("이메일 형식 오류")
        return self.repository.save(email)

print(SignupFacade().signup("a@b.com"))
```

## 관련 패턴

- [[00-Abstract-Factory|Abstract Factory]]: 서브시스템 객체 생성을 퍼사드와 함께 감출 때 사용
- [[16-Mediator|Mediator]]: 미디에이터는 동료 객체 간 통신을 추상화, 퍼사드는 서브시스템 인터페이스를 추상화
- [[04-Singleton|Singleton]]: 퍼사드는 보통 하나
