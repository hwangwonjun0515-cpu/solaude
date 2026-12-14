---
number: 18
pattern: Observer
category: 행위
page: 293
tags: [design-pattern, gof, 행위]
---

# 18. Observer (옵서버)

> 분류: **행위 패턴** · 원서 p.293

## 의도 (Intent)

> Define a one-to-many dependency between objects so that when one object changes state, all its dependents are notified and updated automatically.

객체 사이에 일대다 의존 관계를 정의해, 한 객체의 상태가 바뀌면 그 객체에 의존하는 모든 객체가 자동으로 통지받고 갱신되게 한다.

## 한 줄 비유

유튜브 구독: 채널에 새 영상이 올라오면 구독자 모두에게 알림이 간다.

## 언제 쓰나 (Applicability)

- 한 추상이 두 측면을 가지며 서로 의존할 때, 각각을 독립 객체로 캡슐화하고 싶을 때
- 한 객체의 변경이 다른 객체들의 변경을 부르는데, 몇 개인지 모를 때
- 통지할 대상이 누구인지 모르는 채로 통지해야 할 때(느슨한 결합)

## 구성 요소 (Participants)

- Subject: 옵서버 등록·해제 인터페이스
- Observer: 갱신 인터페이스
- ConcreteSubject: 상태 보관, 바뀌면 옵서버에게 통지
- ConcreteObserver: Subject 상태와 일관성 유지

## 장점과 단점 (Consequences)

**장점**
- Subject와 Observer의 추상적 결합
- 브로드캐스트 방식 통신 지원

**단점**
- 예상치 못한 연쇄 갱신이 일어날 수 있음
- 무엇이 바뀌었는지 알려 주지 않으면 옵서버가 다시 조회해야 함

## 파이썬 예제

```python
class Channel:                          # Subject
    def __init__(self): self.subscribers = []
    def subscribe(self, callback): self.subscribers.append(callback)
    def upload(self, title: str):
        for notify in self.subscribers:
            notify(title)

channel = Channel()
channel.subscribe(lambda title: print(f"알림: {title}"))
channel.upload("타이타닉 분석 영상")
```

## 관련 패턴

- [[16-Mediator|Mediator]]: ChangeManager가 중재자 역할을 할 수 있음
- [[04-Singleton|Singleton]]: ChangeManager를 유일하게 만들 때
