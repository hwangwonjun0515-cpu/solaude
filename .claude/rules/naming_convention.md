# 파일·클래스 네이밍 규칙 (naming_convention)

`backend/`의 파이썬 파일에 적용한다. 우선순위: `CLAUDE.md` > 이 문서

---

## 1. 파일명
- 파일명은 스네이크 표기법(snake_case)으로 쓴다. 예: `crime_service.py`, `population_model.py`

## 2. 새 파일을 만들면 클래스 뼈대를 함께 만든다
- 파일을 만드는 순간(파일 이름을 정하고 엔터를 누르면) 아래 뼈대가 동시에 들어간다.
- 클래스명 = 파일명(확장자 제외)을 파스칼 표기법(PascalCase)으로 바꾼 것
- 기본 내용은 `__init__`에 `pass`만 둔다.

| 파일명 | 클래스명 |
|---|---|
| `crime_service.py` | `CrimeService` |
| `population_model.py` | `PopulationModel` |
| `random_forest_strategy.py` | `RandomForestStrategy` |

```python
class CrimeService:
    def __init__(self):
        pass
```

## 3. 제외 대상
- `*_controller.py`: 컨트롤러는 클래스 뼈대를 만들지 않는다. (FastAPI 라우터 방식 그대로 둔다)
- `__init__.py`: 패키지 표시용 파일이라 비워 둔다.

## 4. 추가 코딩은 승인 후에만
- 뼈대(`__init__` + `pass`) 외의 코드(메서드, 필드, import 등)는 사용자가 승인할 때만 추가한다.
- 사용자가 직접 요청한 기능 구현은 승인받은 추가 코딩으로 본다.
- 이미 코드가 들어 있는 기존 파일에는 이 뼈대를 덮어쓰지 않는다.

## 5. 자동 실행
- Claude가 파일을 만들 때: 이 규칙을 항상 적용해 뼈대를 함께 쓴다.
- VS Code에서 직접 파일을 만들 때: `tools/scaffold_watcher.py`가 `backend/` 아래에 새로 생긴 빈 `.py` 파일에 뼈대를 넣는다.
  - `.vscode/tasks.json`이 폴더를 열 때 자동으로 실행한다. 처음 한 번은 VS Code가 "자동 작업 허용"을 묻는다.
  - 수동 실행: 저장소 폴더에서 `python tools/scaffold_watcher.py`

## 6. 추천 질문은 "예"로 처리
- 작업 중 Claude가 추천안을 두고 "~할까요?"라고 물을 상황이면 묻지 않고 "예"로 보고 바로 진행한다.
- 진행한 내용은 결과 보고에 적는다.
