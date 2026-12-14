---
number: 10
pattern: Flyweight
category: 구조
page: 195
tags: [design-pattern, gof, 구조]
---

# 10. Flyweight (플라이웨이트)

> 분류: **구조 패턴** · 원서 p.195

## 의도 (Intent)

> Use sharing to support large numbers of fine-grained objects efficiently.

공유를 이용해 아주 많은 수의 작은 객체를 효율적으로 지원한다.

## 한 줄 비유

게임 속 나무 숲: 나무 모양(텍스처)은 하나를 공유하고, 위치만 나무마다 따로 가진다.

## 언제 쓰나 (Applicability)

- 객체가 아주 많아 저장 비용이 클 때
- 객체 상태 대부분을 외부(extrinsic)로 뺄 수 있을 때
- 외부 상태를 빼면 많은 객체를 소수의 공유 객체로 대체할 수 있을 때
- 애플리케이션이 객체 동일성에 의존하지 않을 때

## 구성 요소 (Participants)

- Flyweight: 외부 상태를 받는 인터페이스
- ConcreteFlyweight: 공유 가능한 내부(intrinsic) 상태 보관
- UnsharedConcreteFlyweight: 공유하지 않는 객체
- FlyweightFactory: 플라이웨이트를 만들고 공유 관리
- Client: 외부 상태를 계산·보관

## 장점과 단점 (Consequences)

**장점**
- 메모리 절약(공유 객체 수와 내부 상태 크기만큼)

**단점**
- 외부 상태를 찾고 전달하는 실행 비용이 늘어남

## 파이썬 예제

```python
class TreeType:                         # 공유되는 내부 상태
    def __init__(self, texture: str):
        self.texture = texture

class TreeFactory:
    _types: dict[str, TreeType] = {}
    @classmethod
    def get(cls, texture: str) -> TreeType:
        if texture not in cls._types:
            cls._types[texture] = TreeType(texture)
        return cls._types[texture]

forest = [(x, TreeFactory.get("소나무")) for x in range(1000)]  # 위치 = 외부 상태
print(len(TreeFactory._types))  # 1
```

## 관련 패턴

- [[07-Composite|Composite]]: 리프 노드를 공유할 때 함께 쓰임
- [[19-State|State]]: 상태 객체는 플라이웨이트로 공유 가능
- [[20-Strategy|Strategy]]: 전략 객체도 좋은 플라이웨이트
