---
number: 16
pattern: Mediator
category: 행위
page: 273
tags: [design-pattern, gof, 행위]
---

# 16. Mediator (미디에이터(중재자))

> 분류: **행위 패턴** · 원서 p.273

## 의도 (Intent)

> Define an object that encapsulates how a set of objects interact. Mediator promotes loose coupling by keeping objects from referring to each other explicitly, and it lets you vary their interaction independently.

객체들이 어떻게 상호작용하는지를 캡슐화하는 객체를 정의한다. 객체끼리 서로를 직접 참조하지 않게 해 결합도를 낮추고, 상호작용을 독립적으로 바꿀 수 있게 한다.

## 한 줄 비유

공항 관제탑: 비행기끼리 직접 대화하지 않고, 모두 관제탑과만 통신한다.

## 언제 쓰나 (Applicability)

- 객체들이 잘 정의되었지만 복잡하게 통신해 의존 관계가 얽혀 있을 때
- 다른 객체를 너무 많이 참조해 재사용이 어려울 때
- 여러 클래스에 흩어진 동작을 서브클래스를 많이 만들지 않고 조정하고 싶을 때

## 구성 요소 (Participants)

- Mediator: 동료(Colleague)와 통신하는 인터페이스
- ConcreteMediator: 동료들을 알고 협력 동작 구현
- Colleague classes: 다른 동료와 직접 통신하지 않고 중재자와 통신

## 장점과 단점 (Consequences)

**장점**
- 서브클래싱을 줄임
- 동료 객체 간 결합 제거
- 다대다 관계를 일대다로 단순화
- 객체 협력 방식을 한곳에서 파악

**단점**
- 중재자가 모든 조정 로직을 떠안아 거대해질 수 있음

## 파이썬 예제

```python
class ChatRoom:                         # Mediator
    def __init__(self): self.members: list["User"] = []
    def join(self, user: "User"): self.members.append(user); user.room = self
    def send(self, sender: "User", text: str):
        for member in self.members:
            if member is not sender:
                member.receive(f"{sender.name}: {text}")

class User:                             # Colleague
    def __init__(self, name: str): self.name = name; self.room: ChatRoom | None = None
    def say(self, text: str):
        if self.room: self.room.send(self, text)
    def receive(self, text: str): print(f"[{self.name}] {text}")

room = ChatRoom(); a, b = User("나"), User("친구")
room.join(a); room.join(b); a.say("안녕")
```

## 관련 패턴

- [[09-Facade|Facade]]: 퍼사드는 단방향 단순화, 미디에이터는 양방향 협력 조정
- [[18-Observer|Observer]]: 동료가 중재자와 통신할 때 옵서버를 쓸 수 있음
