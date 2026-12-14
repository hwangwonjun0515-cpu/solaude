---
number: 22
pattern: Visitor
category: 행위
page: 331
tags: [design-pattern, gof, 행위]
---

# 22. Visitor (비지터(방문자))

> 분류: **행위 패턴** · 원서 p.331

## 의도 (Intent)

> Represent an operation to be performed on the elements of an object structure. Visitor lets you define a new operation without changing the classes of the elements on which it operates.

객체 구조의 원소들에 수행할 연산을 표현한다. 원소 클래스를 바꾸지 않고 새 연산을 정의할 수 있게 한다.

## 한 줄 비유

세무사 방문: 가게·회사를 돌아다니며 각각에 맞는 세금 계산을 한다. 세금 규칙이 바뀌어도 가게는 바뀌지 않는다.

## 언제 쓰나 (Applicability)

- 서로 다른 인터페이스를 가진 여러 클래스의 객체 구조에, 구체 클래스에 따라 다른 연산을 하고 싶을 때
- 관련 없는 여러 연산으로 원소 클래스를 '오염'시키고 싶지 않을 때
- 객체 구조 클래스는 거의 안 바뀌는데 새 연산은 자주 추가될 때

## 구성 요소 (Participants)

- Visitor: 원소 클래스마다 visit 연산 선언
- ConcreteVisitor: 각 visit 연산 구현
- Element: accept(visitor) 연산 정의
- ConcreteElement: accept에서 visitor.visit_자기자신 호출
- ObjectStructure: 원소를 나열

## 장점과 단점 (Consequences)

**장점**
- 새 연산 추가가 쉬움
- 관련 연산을 한 방문자에 모음
- 방문하며 상태를 누적할 수 있음

**단점**
- 새 원소 클래스 추가가 어려움(모든 방문자 수정)
- 원소의 내부를 공개해야 해 캡슐화가 약해질 수 있음

## 파이썬 예제

```python
class Shop:
    def accept(self, visitor): return visitor.visit_shop(self)

class Company:
    def accept(self, visitor): return visitor.visit_company(self)

class TaxVisitor:
    def visit_shop(self, shop: Shop) -> int: return 10
    def visit_company(self, company: Company) -> int: return 30

print(sum(place.accept(TaxVisitor()) for place in [Shop(), Company()]))  # 40
```

## 관련 패턴

- [[07-Composite|Composite]]: 방문자는 컴포지트 구조에 연산을 적용할 때 쓰임
- [[14-Interpreter|Interpreter]]: 해석 연산을 방문자로 정의할 수 있음
