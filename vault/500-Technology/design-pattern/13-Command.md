---
number: 13
pattern: Command
category: 행위
page: 233
tags: [design-pattern, gof, 행위]
---

# 13. Command (커맨드)

> 분류: **행위 패턴** · 원서 p.233

## 의도 (Intent)

> Encapsulate a request as an object, thereby letting you parameterize clients with different requests, queue or log requests, and support undoable operations.

요청을 객체로 캡슐화해, 서로 다른 요청으로 클라이언트를 매개변수화하고, 요청을 큐에 넣거나 기록하고, 되돌리기(undo)를 지원한다.

## 한 줄 비유

식당 주문서: 손님의 요청을 종이(객체)에 적어 주방에 넘기고, 순서대로 처리하거나 취소할 수 있다.

## 언제 쓰나 (Applicability)

- 수행할 동작을 객체로 매개변수화하고 싶을 때(콜백의 객체지향 버전)
- 요청을 서로 다른 시점에 지정·대기·실행하고 싶을 때
- 실행 취소(undo)를 지원할 때
- 변경 내역을 기록해 장애 후 재실행하고 싶을 때
- 기본 연산 위에 트랜잭션 같은 상위 연산을 구성할 때

## 구성 요소 (Participants)

- Command: 실행 인터페이스
- ConcreteCommand: 수신자와 동작을 묶음
- Client: ConcreteCommand를 만들고 수신자를 설정
- Invoker: 커맨드에 실행을 요청
- Receiver: 실제 작업 수행

## 장점과 단점 (Consequences)

**장점**
- 호출하는 객체와 수행하는 객체를 분리
- 커맨드도 일반 객체라 조작·확장 가능
- 여러 커맨드를 묶은 매크로(복합 커맨드) 가능
- 새 커맨드 추가가 쉬움

**단점**
- 커맨드 클래스가 많아질 수 있음

## 파이썬 예제

```python
class Light:                            # Receiver
    def __init__(self): self.is_on = False

class TurnOnCommand:
    def __init__(self, light: Light): self.light = light
    def execute(self): self.light.is_on = True
    def undo(self): self.light.is_on = False

light = Light()
history = []
command = TurnOnCommand(light)
command.execute(); history.append(command)
history.pop().undo()
print(light.is_on)  # False
```

## 관련 패턴

- [[07-Composite|Composite]]: 매크로 커맨드 구현에 사용
- [[17-Memento|Memento]]: 되돌리기에 필요한 상태 보관
- [[03-Prototype|Prototype]]: 히스토리에 넣기 전 복사가 필요하면 프로토타입 역할
