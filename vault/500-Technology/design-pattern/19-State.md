---
number: 19
pattern: State
category: 행위
page: 305
tags: [design-pattern, gof, 행위]
---

# 19. State (스테이트(상태))

> 분류: **행위 패턴** · 원서 p.305

## 의도 (Intent)

> Allow an object to alter its behavior when its internal state changes. The object will appear to change its class.

객체의 내부 상태가 바뀌면 행동도 바뀌게 한다. 객체가 마치 클래스를 바꾼 것처럼 보인다.

## 한 줄 비유

신호등: 같은 '다음' 버튼이어도 빨강이면 초록으로, 초록이면 노랑으로 바뀐다.

## 언제 쓰나 (Applicability)

- 객체의 행동이 상태에 따라 달라지고, 실행 중 상태에 따라 행동을 바꿔야 할 때
- 연산에 상태별로 갈라지는 큰 조건문(if/elif)이 많을 때

## 구성 요소 (Participants)

- Context: 클라이언트가 쓰는 인터페이스, 현재 State 보관
- State: 상태별 행동 인터페이스
- ConcreteState: 상태 하나의 행동 구현

## 장점과 단점 (Consequences)

**장점**
- 상태별 행동을 한곳에 모음
- 상태 전이를 명확하게 드러냄
- 상태 객체를 공유할 수 있음

**단점**
- 상태 클래스 수가 늘어남

## 파이썬 예제

```python
class Red:
    def next(self): return Green()
    def __str__(self): return "빨강"

class Green:
    def next(self): return Yellow()
    def __str__(self): return "초록"

class Yellow:
    def next(self): return Red()
    def __str__(self): return "노랑"

class TrafficLight:                     # Context
    def __init__(self): self.state = Red()
    def press(self): self.state = self.state.next()

light = TrafficLight(); light.press()
print(light.state)  # 초록
```

## 관련 패턴

- [[10-Flyweight|Flyweight]]: 상태 객체를 언제 어떻게 공유할지 설명
- [[04-Singleton|Singleton]]: 상태 객체는 보통 싱글턴
- [[20-Strategy|Strategy]]: 구조는 비슷하지만 전략은 클라이언트가 골라 주입
