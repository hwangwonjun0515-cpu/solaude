---
number: 17
pattern: Memento
category: 행위
page: 283
tags: [design-pattern, gof, 행위]
---

# 17. Memento (메멘토)

> 분류: **행위 패턴** · 원서 p.283

## 의도 (Intent)

> Without violating encapsulation, capture and externalize an object's internal state so that the object can be restored to this state later.

캡슐화를 깨지 않고 객체의 내부 상태를 포착해 외부에 저장해 두었다가, 나중에 그 상태로 되돌릴 수 있게 한다.

## 한 줄 비유

게임 세이브 파일: 지금 상태를 저장해 두었다가 죽으면 그 시점으로 되돌아간다.

## 언제 쓰나 (Applicability)

- 객체 상태의 스냅숏을 저장해 나중에 복원해야 할 때
- 상태를 얻는 인터페이스를 직접 공개하면 구현이 드러나 캡슐화가 깨질 때

## 구성 요소 (Participants)

- Memento: Originator의 내부 상태를 저장, Originator만 내용에 접근
- Originator: 메멘토를 만들고, 메멘토로 상태를 복원
- Caretaker: 메멘토를 보관만 하고 내용은 건드리지 않음

## 장점과 단점 (Consequences)

**장점**
- 캡슐화 경계를 지킴
- Originator 코드 단순화(상태 보관 책임 분리)

**단점**
- 상태가 크거나 자주 저장하면 비용이 큼
- 언어에 따라 Originator만 접근하게 막기 어려움

## 파이썬 예제

```python
class Editor:                            # Originator
    def __init__(self): self.text = ""
    def save(self) -> dict: return {"text": self.text}       # 메멘토
    def restore(self, memento: dict): self.text = memento["text"]

editor = Editor(); history = []           # Caretaker
editor.text = "첫 줄"; history.append(editor.save())
editor.text = "실수로 지움"
editor.restore(history.pop())
print(editor.text)  # 첫 줄
```

## 관련 패턴

- [[13-Command|Command]]: 되돌리기 상태 보관에 사용
- [[15-Iterator|Iterator]]: 순회 상태 저장에 사용
