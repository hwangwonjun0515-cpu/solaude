---
number: 15
pattern: Iterator
category: 행위
page: 257
tags: [design-pattern, gof, 행위]
---

# 15. Iterator (이터레이터)

> 분류: **행위 패턴** · 원서 p.257

## 의도 (Intent)

> Provide a way to access the elements of an aggregate object sequentially without exposing its underlying representation.

집합 객체의 내부 표현을 드러내지 않고 그 원소들에 순서대로 접근할 방법을 제공한다.

## 한 줄 비유

TV 채널 버튼: 채널이 내부에 어떻게 저장돼 있든 '다음' 버튼만 누르면 차례로 넘어간다.

## 언제 쓰나 (Applicability)

- 집합 객체의 내부 표현을 노출하지 않고 내용에 접근하고 싶을 때
- 여러 방식의 순회를 지원하고 싶을 때
- 서로 다른 집합 구조를 같은 인터페이스로 순회하고 싶을 때(다형적 반복)

## 구성 요소 (Participants)

- Iterator: 원소 접근·순회 인터페이스
- ConcreteIterator: 현재 위치 추적
- Aggregate: 이터레이터 생성 인터페이스
- ConcreteAggregate: 알맞은 ConcreteIterator 반환

## 장점과 단점 (Consequences)

**장점**
- 다양한 순회 방법 지원
- 집합 객체 인터페이스 단순화
- 같은 집합에 여러 순회를 동시에 진행 가능

**단점**
- 순회 중 집합이 바뀌면 안전성 문제(robust iterator 고려)

## 파이썬 예제

```python
class Playlist:
    def __init__(self, songs: list[str]):
        self._songs = songs
    def __iter__(self):                # 파이썬은 이터레이터 패턴이 언어에 내장
        index = 0
        while index < len(self._songs):
            yield self._songs[index]
            index += 1

for song in Playlist(["A", "B", "C"]):
    print(song)
```

## 관련 패턴

- [[07-Composite|Composite]]: 재귀 구조 순회에 자주 쓰임
- [[02-Factory-Method|Factory Method]]: 알맞은 이터레이터 생성에 사용
- [[17-Memento|Memento]]: 순회 상태를 저장할 때
