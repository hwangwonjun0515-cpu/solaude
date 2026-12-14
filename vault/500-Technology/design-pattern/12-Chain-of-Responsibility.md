---
number: 12
pattern: Chain of Responsibility
category: 행위
page: 223
tags: [design-pattern, gof, 행위]
---

# 12. Chain of Responsibility (책임 연쇄)

> 분류: **행위 패턴** · 원서 p.223

## 의도 (Intent)

> Avoid coupling the sender of a request to its receiver by giving more than one object a chance to handle the request. Chain the receiving objects and pass the request along the chain until an object handles it.

요청을 처리할 기회를 여러 객체에 줘서 요청 송신자와 수신자의 결합을 피한다. 수신 객체들을 사슬로 엮고, 어떤 객체가 처리할 때까지 요청을 사슬을 따라 넘긴다.

## 한 줄 비유

고객센터 문의: 상담원 → 팀장 → 본사 순으로, 해결할 수 있는 사람이 나올 때까지 넘어간다.

## 언제 쓰나 (Applicability)

- 요청을 처리할 객체가 여럿이고, 누가 처리할지 미리 정해지지 않았을 때
- 수신자를 명시하지 않고 여러 객체 중 하나에 요청하고 싶을 때
- 처리 객체 집합을 동적으로 정해야 할 때

## 구성 요소 (Participants)

- Handler: 요청 처리 인터페이스, 후임자(successor) 연결
- ConcreteHandler: 처리할 수 있으면 처리, 아니면 후임자에게 넘김
- Client: 사슬의 첫 객체에 요청

## 장점과 단점 (Consequences)

**장점**
- 결합도 감소
- 객체에 책임을 배정하는 유연성 증가

**단점**
- 요청이 끝까지 처리되지 않을 수도 있음(보장 없음)

## 파이썬 예제

```python
class Handler:
    def __init__(self, successor: "Handler | None" = None):
        self.successor = successor
    def handle(self, amount: int) -> str:
        if self.successor:
            return self.successor.handle(amount)
        return "처리 불가"

class Staff(Handler):
    def handle(self, amount: int) -> str:
        return "직원 승인" if amount <= 10 else super().handle(amount)

class Manager(Handler):
    def handle(self, amount: int) -> str:
        return "팀장 승인" if amount <= 100 else super().handle(amount)

print(Staff(Manager()).handle(50))  # 팀장 승인
```

## 관련 패턴

- [[07-Composite|Composite]]: 부모가 후임자 역할을 하며 함께 쓰임
