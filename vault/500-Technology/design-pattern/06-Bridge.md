---
number: 06
pattern: Bridge
category: 구조
page: 151
tags: [design-pattern, gof, 구조]
---

# 06. Bridge (브리지)

> 분류: **구조 패턴** · 원서 p.151

## 의도 (Intent)

> Decouple an abstraction from its implementation so that the two can vary independently.

추상(기능)과 구현을 분리해 둘이 독립적으로 변할 수 있게 한다.

## 한 줄 비유

TV 리모컨과 TV: 리모컨 종류(기본·고급)와 TV 제조사를 따로 늘려도 서로 조합된다.

## 언제 쓰나 (Applicability)

- 추상과 구현이 영구적으로 묶이는 것을 피하고 싶을 때(실행 중 구현 교체)
- 추상과 구현 모두 서브클래싱으로 확장해야 할 때
- 구현을 바꿔도 클라이언트를 다시 컴파일하지 않게 하고 싶을 때
- 클래스 수가 조합 폭발(곱셈)로 늘어날 때

## 구성 요소 (Participants)

- Abstraction: 추상 인터페이스, Implementor 참조 보관
- RefinedAbstraction: 확장된 추상
- Implementor: 구현 클래스의 인터페이스
- ConcreteImplementor: 실제 구현

## 장점과 단점 (Consequences)

**장점**
- 인터페이스와 구현의 분리
- 확장성 향상(양쪽 독립 확장)
- 구현 세부를 클라이언트에게서 숨김

**단점**
- 처음부터 설계해야 하고 구조가 복잡해질 수 있음

## 파이썬 예제

```python
class Device:                          # Implementor
    def set_volume(self, value: int) -> str: ...

class Tv(Device):
    def set_volume(self, value: int) -> str: return f"TV 볼륨 {value}"

class Radio(Device):
    def set_volume(self, value: int) -> str: return f"라디오 볼륨 {value}"

class Remote:                          # Abstraction
    def __init__(self, device: Device):
        self.device = device
    def mute(self) -> str:
        return self.device.set_volume(0)

print(Remote(Radio()).mute())
```

## 관련 패턴

- [[00-Abstract-Factory|Abstract Factory]]: 브리지를 만들고 설정하는 데 쓸 수 있음
- [[05-Adapter|Adapter]]: 어댑터는 사후에, 브리지는 사전에 적용
