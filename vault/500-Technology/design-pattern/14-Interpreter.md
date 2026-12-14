---
number: 14
pattern: Interpreter
category: 행위
page: 243
tags: [design-pattern, gof, 행위]
---

# 14. Interpreter (인터프리터)

> 분류: **행위 패턴** · 원서 p.243

## 의도 (Intent)

> Given a language, define a represention for its grammar along with an interpreter that uses the representation to interpret sentences in the language.

어떤 언어에 대해 그 문법의 표현을 정의하고, 그 표현을 이용해 언어의 문장을 해석하는 해석기를 함께 정의한다.

## 한 줄 비유

계산기: '1 + 2 - 3' 같은 문장을 규칙(문법)대로 나눠 하나씩 계산한다.

## 언제 쓰나 (Applicability)

- 해석할 언어가 있고, 그 문장을 추상 구문 트리로 표현할 수 있을 때
- 문법이 단순할 때(복잡하면 파서 생성기가 나음)
- 효율이 아주 중요하지 않을 때

## 구성 요소 (Participants)

- AbstractExpression: interpret 연산 선언
- TerminalExpression: 문법의 말단 기호 해석
- NonterminalExpression: 문법 규칙 하나당 하나, 하위 식을 보관
- Context: 해석에 필요한 전역 정보
- Client: 구문 트리를 만들고 interpret 호출

## 장점과 단점 (Consequences)

**장점**
- 문법을 바꾸거나 확장하기 쉬움
- 문법 구현이 쉬움
- 식을 해석하는 새 방법 추가 가능

**단점**
- 복잡한 문법은 관리하기 어려움(규칙마다 클래스)

## 파이썬 예제

```python
class Number:
    def __init__(self, value: int): self.value = value
    def interpret(self) -> int: return self.value

class Add:
    def __init__(self, left, right): self.left, self.right = left, right
    def interpret(self) -> int: return self.left.interpret() + self.right.interpret()

class Subtract:
    def __init__(self, left, right): self.left, self.right = left, right
    def interpret(self) -> int: return self.left.interpret() - self.right.interpret()

# 1 + 2 - 3
print(Subtract(Add(Number(1), Number(2)), Number(3)).interpret())  # 0
```

## 관련 패턴

- [[07-Composite|Composite]]: 추상 구문 트리는 컴포지트
- [[10-Flyweight|Flyweight]]: 말단 기호를 공유할 때
- [[15-Iterator|Iterator]]: 구조 순회에 사용
- [[22-Visitor|Visitor]]: 각 노드의 동작을 한 클래스로 모을 때
