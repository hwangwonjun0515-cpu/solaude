---
number: 05
pattern: Adapter
category: 구조
page: 139
tags: [design-pattern, gof, 구조]
---

# 05. Adapter (어댑터)

> 분류: **구조 패턴** · 원서 p.139

## 의도 (Intent)

> Convert the interface of a class into another interface clients expect. Adapter lets classes work together that couldn't otherwise because of incompatible interfaces.

클래스의 인터페이스를 클라이언트가 기대하는 다른 인터페이스로 변환한다. 인터페이스가 맞지 않아 함께 쓸 수 없던 클래스들을 함께 동작하게 한다.

## 한 줄 비유

해외여행용 돼지코 변환 플러그: 콘센트 모양이 달라도 꽂을 수 있게 해 준다.

## 언제 쓰나 (Applicability)

- 기존 클래스를 쓰고 싶은데 인터페이스가 맞지 않을 때
- 관련 없는 클래스들과 협력할 재사용 클래스를 만들 때
- (객체 어댑터) 여러 서브클래스를 각각 상속해 맞추기 어려울 때

## 구성 요소 (Participants)

- Target: 클라이언트가 쓰는 인터페이스
- Client: Target 인터페이스로 객체와 협력
- Adaptee: 맞춰야 하는 기존 인터페이스
- Adapter: Adaptee를 Target에 맞춤

## 장점과 단점 (Consequences)

**장점**
- 기존 코드를 수정하지 않고 재사용
- 클래스 어댑터(상속)와 객체 어댑터(합성) 중 선택 가능

**단점**
- 어댑터 계층이 많아지면 코드 흐름을 따라가기 어려움

## 파이썬 예제

```python
class OldPrinter:                      # Adaptee
    def print_text(self, text: str) -> str:
        return f"[old] {text}"

class Printer:                         # Target
    def print(self, message: str) -> str: ...

class PrinterAdapter(Printer):         # Adapter
    def __init__(self, old: OldPrinter):
        self.old = old
    def print(self, message: str) -> str:
        return self.old.print_text(message)

print(PrinterAdapter(OldPrinter()).print("안녕"))
```

## 관련 패턴

- [[06-Bridge|Bridge]]: 구조는 비슷하지만 브리지는 설계 초기에, 어댑터는 이미 만든 클래스를 맞출 때 씀
- [[08-Decorator|Decorator]]: 인터페이스를 바꾸지 않고 기능을 덧붙임
- [[11-Proxy|Proxy]]: 인터페이스를 바꾸지 않고 대리함
