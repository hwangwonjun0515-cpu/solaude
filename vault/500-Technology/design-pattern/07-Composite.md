---
number: 07
pattern: Composite
category: 구조
page: 163
tags: [design-pattern, gof, 구조]
---

# 07. Composite (컴포지트)

> 분류: **구조 패턴** · 원서 p.163

## 의도 (Intent)

> Compose objects into tree structures to represent part-whole hierarchies. Composite lets clients treat individual objects and compositions of objects uniformly.

객체들을 트리 구조로 구성해 부분-전체 계층을 표현한다. 클라이언트가 개별 객체와 복합 객체를 똑같이 다룰 수 있게 한다.

## 한 줄 비유

폴더와 파일: 폴더 안에 파일도, 폴더도 들어가고, '크기 구하기'는 둘 다에 똑같이 할 수 있다.

## 언제 쓰나 (Applicability)

- 객체의 부분-전체 계층을 표현하고 싶을 때
- 클라이언트가 개별 객체와 복합 객체의 차이를 신경 쓰지 않게 하고 싶을 때

## 구성 요소 (Participants)

- Component: 공통 인터페이스
- Leaf: 자식이 없는 기본 객체
- Composite: 자식을 보관하고 자식에게 연산을 위임
- Client: Component 인터페이스로 조작

## 장점과 단점 (Consequences)

**장점**
- 기본 객체와 복합 객체를 일관되게 다룸
- 클라이언트 코드 단순화
- 새 구성요소 추가가 쉬움

**단점**
- 설계가 지나치게 일반화되어, 특정 구성요소만 허용하는 제약을 타입으로 표현하기 어려움

## 파이썬 예제

```python
class File:
    def __init__(self, size: int):
        self.size_value = size
    def size(self) -> int:
        return self.size_value

class Folder:
    def __init__(self):
        self.children: list["File | Folder"] = []
    def add(self, child: "File | Folder"):
        self.children.append(child)
    def size(self) -> int:
        return sum(child.size() for child in self.children)

root = Folder(); sub = Folder()
sub.add(File(10)); root.add(sub); root.add(File(5))
print(root.size())  # 15
```

## 관련 패턴

- [[12-Chain-of-Responsibility|Chain of Responsibility]]: 부모를 후임자로 삼아 함께 쓰임
- [[08-Decorator|Decorator]]: 함께 쓰이는 경우가 많음
- [[15-Iterator|Iterator]]: 컴포지트 순회에 사용
- [[22-Visitor|Visitor]]: 컴포지트·리프에 흩어진 연산을 한곳에 모음
