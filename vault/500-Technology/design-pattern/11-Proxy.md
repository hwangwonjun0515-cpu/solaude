---
number: 11
pattern: Proxy
category: 구조
page: 207
tags: [design-pattern, gof, 구조]
---

# 11. Proxy (프록시)

> 분류: **구조 패턴** · 원서 p.207

## 의도 (Intent)

> Provide a surrogate or placeholder for another object to control access to it.

다른 객체에 대한 접근을 제어하기 위해 대리자(자리 표시자)를 제공한다.

## 한 줄 비유

신용카드: 현금(실제 객체) 대신 쓰지만, 결제 시점에만 실제 계좌에 접근한다.

## 언제 쓰나 (Applicability)

- 원격 프록시: 다른 주소 공간의 객체를 로컬처럼 쓸 때
- 가상 프록시: 비싼 객체를 실제로 필요할 때 만들 때(지연 로딩)
- 보호 프록시: 접근 권한을 검사할 때
- 스마트 참조: 참조 횟수, 잠금 등 추가 작업이 필요할 때

## 구성 요소 (Participants)

- Proxy: 실제 객체 참조 보관, 같은 인터페이스 제공, 접근 제어
- Subject: RealSubject와 Proxy의 공통 인터페이스
- RealSubject: 실제 객체

## 장점과 단점 (Consequences)

**장점**
- 원격 위치·생성 비용·접근 권한을 클라이언트에게서 감춤
- copy-on-write 같은 최적화 가능

**단점**
- 간접 계층이 하나 늘어 응답이 느려지거나 코드가 복잡해질 수 있음

## 파이썬 예제

```python
class Image:
    def __init__(self, path: str):
        print(f"{path} 로딩(비쌈)")
        self.path = path
    def show(self) -> str: return f"{self.path} 표시"

class ImageProxy:
    def __init__(self, path: str):
        self.path = path
        self.real: Image | None = None
    def show(self) -> str:
        if self.real is None:          # 처음 필요할 때만 생성
            self.real = Image(self.path)
        return self.real.show()

image = ImageProxy("titanic.webp")
print(image.show())
```

## 관련 패턴

- [[05-Adapter|Adapter]]: 어댑터는 다른 인터페이스를, 프록시는 같은 인터페이스를 제공
- [[08-Decorator|Decorator]]: 구현은 비슷하지만 데코레이터는 책임 추가, 프록시는 접근 제어가 목적
