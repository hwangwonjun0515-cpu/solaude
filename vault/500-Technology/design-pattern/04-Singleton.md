---
number: 04
pattern: Singleton
category: 생성
page: 127
tags: [design-pattern, gof, 생성]
---

# 04. Singleton (싱글턴)

> 분류: **생성 패턴** · 원서 p.127

## 의도 (Intent)

> Ensure a class only has one instance, and provide a global point of access to it.

클래스의 인스턴스가 오직 하나만 존재하도록 보장하고, 그 인스턴스에 접근할 전역 지점을 제공한다.

## 한 줄 비유

나라의 대통령: 한 시기에 한 명뿐이고, 누구나 '대통령'이라고 부르면 같은 사람을 가리킨다.

## 언제 쓰나 (Applicability)

- 클래스 인스턴스가 정확히 하나여야 하고, 잘 알려진 접근 지점이 필요할 때
- 유일한 인스턴스를 서브클래스로 확장할 수 있어야 하고, 클라이언트 코드를 바꾸지 않고 확장된 인스턴스를 쓸 수 있어야 할 때

## 구성 요소 (Participants)

- Singleton: 유일한 인스턴스에 접근하는 클래스 연산(instance)을 정의, 유일 인스턴스 생성 책임

## 장점과 단점 (Consequences)

**장점**
- 인스턴스 접근 제어
- 전역 변수보다 이름 공간을 덜 더럽힘
- 필요하면 인스턴스 개수를 바꾸기 쉬움

**단점**
- 전역 상태가 되어 테스트가 어려워지고 숨은 의존성이 생김
- 멀티스레드 환경에서 생성 시점 동기화 주의

## 파이썬 예제

```python
class Settings:
    _instance: "Settings | None" = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance.backend_url = "http://127.0.0.1:8080"
        return cls._instance

print(Settings() is Settings())  # True
```

## 관련 패턴

- [[00-Abstract-Factory|Abstract Factory]]: 구체 팩토리는 보통 싱글턴
- [[01-Builder|Builder]]: 빌더도 싱글턴으로 구현 가능
- [[09-Facade|Facade]]: 퍼사드 객체는 보통 하나라 싱글턴이 많음
