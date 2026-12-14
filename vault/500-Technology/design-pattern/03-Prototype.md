---
number: 03
pattern: Prototype
category: 생성
page: 117
tags: [design-pattern, gof, 생성]
---

# 03. Prototype (프로토타입)

> 분류: **생성 패턴** · 원서 p.117

## 의도 (Intent)

> Specify the kinds of objects to create using a prototypical instance, and create new objects by copying this prototype.

원형(프로토타입) 인스턴스로 생성할 객체의 종류를 정하고, 그 원형을 복사해서 새 객체를 만든다.

## 한 줄 비유

도장 찍기: 원본 도장 하나로 똑같은 모양을 계속 찍어 낸다.

## 언제 쓰나 (Applicability)

- 생성할 클래스를 실행 중에 지정할 때(동적 로딩 등)
- 제품 계층과 나란한 팩토리 계층을 만들기 싫을 때
- 클래스의 인스턴스가 몇 가지 상태 조합만 가질 때, 매번 새로 만드는 것보다 복제가 편할 때

## 구성 요소 (Participants)

- Prototype: 자기 복제 인터페이스
- ConcretePrototype: 자기 복제 연산 구현
- Client: 프로토타입에게 복제를 요청해 새 객체를 얻음

## 장점과 단점 (Consequences)

**장점**
- 실행 중 제품 추가·삭제 가능
- 값만 바꿔 새 객체 종류를 정의
- 서브클래스 수를 줄임

**단점**
- 모든 클래스가 복제(clone) 연산을 올바르게 구현해야 함(순환 참조, 깊은 복사 문제)

## 파이썬 예제

```python
import copy

class Monster:
    def __init__(self, name: str, skills: list[str]):
        self.name = name
        self.skills = skills
    def clone(self) -> "Monster":
        return copy.deepcopy(self)

slime = Monster("슬라임", ["점프"])
red_slime = slime.clone()
red_slime.name = "빨간 슬라임"
red_slime.skills.append("불꽃")
print(slime.skills, red_slime.skills)  # ['점프'] ['점프', '불꽃']
```

## 관련 패턴

- [[00-Abstract-Factory|Abstract Factory]]: 경쟁 관계이면서 함께 쓰이기도 함(팩토리가 프로토타입 집합을 보관)
- [[07-Composite|Composite]]: 컴포지트·데코레이터를 많이 쓰는 설계에서 프로토타입이 유용
- [[08-Decorator|Decorator]]: 위와 같음
