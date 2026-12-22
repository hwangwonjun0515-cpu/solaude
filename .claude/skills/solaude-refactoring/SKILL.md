---
name: "solaude-refactoring"
description: "backend/spokes 아래 기존 기능 폴더를 solaude-clean 표준(헥사고날 + 클린 + DDD)에 맞게 파일 위치와 코드(클래스명·import·데이터 경로·계층 책임·포트 주입)까지 함께 리팩터링하는 명령어"
---

# solaude-refactoring

인자로 기존 기능 폴더 경로를 받는다 (여러 개 가능). 예: `/solaude-refactoring backend/spokes/workspace/seoul`

표준 구조는 `.claude/skills/solaude-clean/scripts/scaffold.py`의 `LAYOUT`·`FILES` 하나뿐이다. `scripts/audit.py`가 그 표준과 기존 코드를 비교한다.

**이 스킬은 파일만 옮기지 않는다.** 파일을 옮기면 그 파일 안의 코드(클래스명, import, `Path(__file__)` 경로, 실행 안내 주석, 계층 책임)도 새 위치와 아래 규칙에 맞게 함께 고친다. 파일만 옮기고 코드를 그대로 두면 서버가 뜨지 않는다.

## 필수 규칙 (MUST)

1. MUST: 인자는 `backend/spokes/` 아래 기능 폴더여야 한다. 아니면 아무것도 바꾸지 않고 알린다. (`audit.py`가 검사한다)
2. MUST: **동작을 바꾸지 않는다.** API 경로·HTTP 메서드·요청/응답 필드, 응답 값, 오류 코드, 계산 결과는 전과 같아야 한다. 비즈니스 로직을 고치거나 기능을 추가하지 않는다.
3. MUST: 바꾸기 전에 **기준선**(점검 결과, import, 실제 API 응답)을 기록하고, 바꾼 뒤 같은 검사를 돌려 비교한다. 기준선에서 이미 실패하던 항목은 "기존 문제"로 따로 보고한다.
4. MUST: 아래 **코드 수정 규칙 A~I**를 옮긴 모든 파일과, 그 파일을 쓰는 모든 곳에 적용한다.
5. MUST: 파일 이동은 git이 추적하는 파일이면 `git mv`, 아니면 일반 이동으로 한다. 옮길 위치에 **코드가 있는 파일**이 있으면 덮어쓰지 않고 합친 뒤 이유를 보고한다. scaffold가 만든 빈 뼈대(`class X: __init__ pass`)나 빈 파일이면 지우고 옮긴다.
6. MUST: 지우는 것은 **빈 것만** 지운다 (빈 파일, 뼈대만 있는 파일, 빈 폴더). 코드가 있는 `.py`, 파일이 든 `data/`, `.env`, `requirements.txt`, csv 등은 지우지 않는다. 다른 곳에 똑같은 코드가 있는 복사본만 예외로 지울 수 있고, 같은지 비교한 결과를 보고한다.
7. MUST: 다른 기능 폴더는 import 경로 수정 외에는 건드리지 않는다. 검사 설정(ESLint·pytest·tsconfig)은 바꾸지 않는다. 테스트 기준값을 낮추거나 테스트를 지우지 않는다.
8. MUST: **`data/`·`tests/` 폴더는 필요할 때만 둔다.** 데이터셋이 없는 기능에는 `data/`를, 테스트(`test_*.py`)가 없는 기능에는 `tests/`를 만들지 않는다.
   - 뼈대를 채울 때 `scaffold.py`에 `--with`를 붙이지 않는다. 기능에 이미 데이터셋이나 테스트가 있으면 그 폴더는 그대로 둔다.
   - 데이터 파일 없이 비어 있는 `data/`, `__init__.py`만 있는 `tests/`는 지운다 (`audit.py`의 "필요 없는 폴더").
   - 옮기는 코드가 데이터셋을 읽거나 테스트를 옮겨 올 때만 그 폴더를 만든다.
9. MUST: 끝나면 `audit.py` **문제 0건**이어야 한다. "확인 필요"로 남은 항목은 하나씩 이유를 보고한다. 데이터 접근 분리(규칙 E)를 "다음 단계"로 미루지 않는다.

## 계층 책임 (헥사고날 + 클린 + DDD)

| 위치 | 맡는 일 | 하면 안 되는 일 |
|---|---|---|
| `adapter/inbound/api/v1/router` | `APIRouter`로 요청 받기 → schema/dto로 검증 → 저장소를 만들어 interactor에 주입하고 호출 → 예외를 HTTP 오류로 바꿔 반환 | 비즈니스 로직, 데이터 가공, 파일·DB 직접 접근 (`CLAUDE.md` 5번) |
| `adapter/inbound/api/v1/schema` | 라우터에서만 쓰는 Pydantic 요청·응답 모델 (snake_case 영문 키) | 도메인 규칙 |
| `adapter/inbound/api/v1/presenter`·`view_model` | interactor 결과를 응답 형태로 바꾸기 | 계산·조회 |
| `adapter/inbound/agent` | 에이전트(채팅) 입력 → interactor 호출 | 비즈니스 로직 |
| `adapter/outbound/repository` | 파일(csv·엑셀·json), 외부 API, 메일(IMAP·SMTP), Supabase 접근. 저장소 포트를 구현 | 비즈니스 판단 |
| `adapter/outbound/orm`·`mapper` | DB 행 모양 / DB 행 ↔ 엔티티 변환 | 비즈니스 판단 |
| `use_cases/ports` | 입력 포트(`_input_port`·`_use_case`), 출력 포트(`_output_port`), 저장소 포트(`_repository_port`). 모두 `ABC` 인터페이스 | 구현 코드 |
| `use_cases/interactors` | 업무 흐름 조립 (옛 `*_service.py`의 업무 로직). 저장소는 생성자로 주입받는다 | 파일·네트워크 접근, adapter import, FastAPI·Supabase import |
| `use_cases/dtos` | 계층 사이에 넘기는 데이터. interactor가 만들어 돌려주는 Pydantic 모델은 여기에 둔다. 한 파일에 여러 클래스 가능 | 로직 |
| `domain/entities`·`vos`·`strategies`·`constants` | 순수 도메인 규칙 | 프레임워크·파일 접근, use_cases·adapter import |
| `tests` | `test_*.py` | — |

**의존 방향**: `adapter → use_cases → domain`. 안쪽은 바깥쪽을 모른다.

## 코드 수정 규칙 (MUST)

### A. 클래스 이름 = 파일 이름
- 파일명 PascalCase가 클래스명이다. 예: `cctv_interactor.py` → `CctvInteractor`, `svm_strategy.py` → `SvmStrategy` (약어도 이 규칙을 따른다).
- 옛 이름을 쓰는 **모든 곳**을 같이 바꾼다: 기능 내부, `backend/main.py`, 다른 기능, `tests`, `.claude/rules/*.md`, 주석.
- 한글 조사가 붙은 이름(`TitanicModel의`)은 정규식 `\b`로 안 잡힌다. `OldName(?![A-Za-z0-9_])`로 찾거나 따로 바꾼다.
- 바꾼 뒤 Grep으로 옛 이름이 **0건**인지 확인한다.
- 예외(클래스 검사 안 함): `router/`(모듈 단위 `router = APIRouter()`), `schema/`·`dtos/`(Pydantic 여러 개), `constants/`, `tests/`, `*_controller.py`.

### B. import 경로
- 기능 **내부**는 상대 import, 기능 **밖**(`main.py`, 다른 기능)은 절대 import(`spokes...`, `shared...`)를 쓴다.
- 절대 import에 `backend.` 접두어를 붙이지 않는다. Vercel은 `backend` 폴더를 루트로 올려서 `backend`라는 패키지가 없다. (2026-12-22 배포가 `No module named 'backend'`로 모든 요청에 실패했다.)
- 점 개수 = 그 파일이 있는 폴더에서 기능 폴더까지 올라가는 단계 + 1. 아래 표를 그대로 쓴다.

| 파일 위치 | 기능 폴더(루트)까지 | 예 |
|---|---|---|
| `adapter/inbound/api/v1/router` 등 `api/v1/*` | `......` (6개) | `from ......use_cases.interactors.x_interactor import XInteractor` |
| 같은 `api/v1` 안 다른 폴더 | `..` | `from ..schema.x_schema import XRequest` |
| `api/v1/*` → `adapter/outbound` | `.....` (5개) | `from .....outbound.repository.x_repository import XRepository` |
| `adapter/outbound/repository` 등 `outbound/*` | `....` (4개) | `from ....use_cases.ports.x_repository_port import XRepositoryPort` |
| `adapter/inbound/agent` | `....` (4개) | `from ....use_cases.interactors.x_interactor import XInteractor` |
| `use_cases/*`, `domain/*` | `...` (3개) | `from ...domain.entities.x_entity import XEntity` |
| 같은 계층 안 다른 폴더 | `..` | `from ..ports.x_use_case import XUseCase` |
| `tests` | `..` | `from ..use_cases.interactors.x_interactor import XInteractor` |
| 기능 루트 파일 (`submit_*.py` 등) | `.` | `from .use_cases.interactors.x_interactor import XInteractor` |

- 옛 경로(`app.service`, `domain.model`, `controller.` 등)를 가리키는 import는 모두 새 경로로 바꾼다.

### C. `Path(__file__)` 데이터 경로
파일이 옮겨지면 `parent.parent`·`parents[N]` 단계가 달라져 `data/`를 못 찾는다. 새 위치 기준으로 다시 센다.

| 파일 위치 | 기능 폴더(`data/`가 있는 곳) |
|---|---|
| 기능 루트 | `Path(__file__).resolve().parent` (= `parents[0]`) |
| `tests`, `domain`·`use_cases` 바로 아래 파일 | `parents[1]` |
| `use_cases/interactors`, `domain/entities` 등 | `parents[2]` |
| `adapter/outbound/repository` 등, `adapter/inbound/agent` | `parents[3]` |
| `adapter/inbound/api/v1/router` 등 | `parents[5]` |

- 저장소 루트(`frontend/` 등)를 가리키는 경로도 같은 방식으로 다시 센다.
- `audit.py`의 "데이터 경로 깨짐"이 0건이어야 한다.

### D. Pydantic 모델 위치
- 라우터만 쓰는 요청·응답 모델 → `adapter/inbound/api/v1/schema/<name>_schema.py`
- interactor나 outbound 저장소가 만들거나 받는 모델 → `use_cases/dtos/<name>_dto.py`
- 도메인 클래스와 같은 파일에 섞여 있으면 나눈다. 클래스 이름은 바꾸지 않는다. 바꾸면 OpenAPI 스키마 이름이 달라진다.

### E. 데이터 접근 분리 (포트 + 주입)
interactor·domain·inbound adapter 안에서 파일·네트워크를 직접 다루면(`open`, `read_csv`, `read_excel`, `read_text`, `to_csv`, `save`, `requests`, `httpx`, `imaplib`, `smtplib` 등) 저장소로 옮긴다. `audit.py`의 "계층 규칙 위반 (파일·네트워크 접근)"이 0건이어야 한다.

```python
# use_cases/ports/<name>_repository_port.py : 약속(인터페이스)
from abc import ABC, abstractmethod

class XRepositoryPort(ABC):
    @abstractmethod
    def extract(self) -> pd.DataFrame:
        ...

# adapter/outbound/repository/<source>_<name>_repository.py : 실제 파일·API 접근
from ....use_cases.ports.x_repository_port import XRepositoryPort

DATA_PATH = Path(__file__).resolve().parents[3] / "data" / "x.csv"

class CsvXRepository(XRepositoryPort):
    def extract(self) -> pd.DataFrame:
        return pd.read_csv(DATA_PATH)

# use_cases/interactors/<name>_interactor.py : 포트에만 의존
from ..ports.x_repository_port import XRepositoryPort

class XInteractor:
    def __init__(self, repository: XRepositoryPort):
        # 어떤 저장소를 쓸지는 바깥(라우터)이 정해서 넣어 준다
        self.repository = repository

# adapter/inbound/api/v1/router/<name>_router.py : 조립(주입)은 라우터가 한다
from ......use_cases.interactors.x_interactor import XInteractor
from .....outbound.repository.csv_x_repository import CsvXRepository

@router.get("/x", response_model=list[XResponse])
def get_x():
    return XInteractor(CsvXRepository()).fetch()
```
- interactor끼리 서로 만들어 쓰면(`TitanicInteractor`가 `ExtractInteractor()` 생성) 저장소도 생성자로 이어서 넘긴다.
- 테스트와 기능 루트 스크립트도 같은 방식으로 저장소를 만들어 넘긴다.
- 저장소 이름은 접근 대상을 앞에 붙인다: `supabase_x_repository.py`, `csv_x_repository.py`, `gmail_mail_repository.py`, `kasi_lunar_calendar_repository.py`.

### F. 포트 상속
- `use_cases/ports`에 interactor용 입력 포트(`<x>_use_case.py`·`<x>_input_port.py`)가 있으면 interactor가 그 포트를 상속한다. 예: `class TitanicInteractor(TitanicUseCase):`
- 포트의 클래스명도 규칙 A를 따른다(`PredictUseCase`). 포트가 구현 클래스 이름(`PredictService`)을 쓰고 있으면 고친다.

### G. 라우터 코드
- 라우터 안의 변수 이름도 역할에 맞춘다: `seoul_service = SeoulService()` → `seoul_interactor = SeoulInteractor()`
- `ValueError` → 400처럼 예외를 HTTP 오류로 바꾸는 코드는 라우터에 그대로 둔다 (응답 코드가 같아야 한다).

### H. 실행 안내 주석과 단독 실행 코드
- `# 실행: python -m ...`, `python backend/...py` 같은 안내는 새 모듈 경로로 고친다. 예: `# 실행: backend 폴더에서 python -m spokes.workspace.seoul.adapter.inbound.api.v1.router.cctv_router`
- `audit.py`의 "실행 안내 경로 깨짐"이 0건이어야 한다.
- 어느 계층에도 맞지 않는 단독 실행 스크립트(`submit_*.py`, `lesson_charts.py`, 따로 실행하는 `main.py`)는 기능 루트에 두고, 그 안의 import(B)와 경로(C)만 고친다.

### I. 안전하게 고치기
- 여러 파일을 고칠 때는 바꿀 내용을 모두 메모리에 모은다. 각 `old` 문자열이 **정확히 1번** 있는지 확인하고, 모든 확인을 통과한 뒤에 한 번에 쓴다. 중간에 실패해서 일부 파일만 바뀌는 일을 막기 위해서다.
- BOM 없는 UTF-8, 줄바꿈 LF로 쓴다.

## 실행 순서

```powershell
cd C:\Users\hi\Documents\Solaude
& "$(conda info --base)\shell\condabin\conda-hook.ps1"
conda activate venv
$target = "backend/spokes/workspace/seoul"   # 인자 경로 (저장소 기준)
$feature = $target -replace '^backend/', ''    # backend 폴더 기준 경로: import 확인·pytest는 backend 폴더에서 한다 (배포 루트와 같게)

# --- 1. 기준선 기록 (바꾸기 전) -----------------------------------------------
python .claude/skills/solaude-refactoring/scripts/audit.py --target $target
cd backend
python -c "import importlib, pathlib, sys; [importlib.import_module('.'.join(p.with_suffix('').parts)) for p in sorted(pathlib.Path(sys.argv[1]).rglob('*.py')) if p.name != '__init__.py' and '__pycache__' not in p.parts]; print('import OK')" $feature
python -m pytest $feature -q
cd ..
# 실제 API 응답 기록: 기능의 엔드포인트를 정상·오류 요청으로 호출해 상태 코드와 JSON을 저장한다
#   (backend 폴더에서 fastapi.testclient.TestClient로 main.app 호출, 결과는 scratchpad에 저장)
#   지금 서버가 import되지 않으면 마지막으로 동작하던 커밋을 git worktree로 scratchpad에 꺼내 같은 요청을 보낸다

# --- 2. 표준 뼈대 채우기 ------------------------------------------------------
python .claude/skills/solaude-clean/scripts/scaffold.py --target $target   # --with 없이: data/·tests/는 만들지 않는다

# --- 3. 계획: audit 결과로 "현재 → 변경 후 | 클래스명 | 코드 수정 | 이유" 표를 만든다 ---
#    사용자에게 묻지 않고 바로 진행한다 (naming_convention 6번)

# --- 4. 적용 (순서대로) ---------------------------------------------------------
# a. 파일 이동 (규칙 5)
# b. 클래스명 변경과 모든 참조 수정 (A)
# c. import 경로 수정 (B), 데이터 경로 수정 (C), 실행 안내 수정 (H)
# d. Pydantic 분리 (D), 데이터 접근 분리 + 주입 (E), 포트 상속 (F), 라우터 정리 (G)
# e. main.py·다른 기능·.claude/rules 문서의 경로와 이름 수정
# f. 빈 표준 외 폴더 삭제, 필요 없는 data/·tests/ 삭제 (규칙 8)

# --- 5. 검증 (1단계와 같은 검사를 다시 실행해 비교) -------------------------------
python .claude/skills/solaude-refactoring/scripts/audit.py --target $target   # 문제 0건
# + backend 폴더에서: 기능 폴더 import, python -c "import main", pytest
# + 실제 API 응답이 기준선과 같은지 (상태 코드와 JSON 해시 비교)
# + Grep으로 옛 클래스명·옛 경로 0건
```

## audit.py가 검사하는 것

| 구분 | 항목 |
|---|---|
| 구조 | `__init__.py` 없음, 표준 위치가 아닌 파일, 폴더 이름 규칙 위반, 표준에 없는 폴더, 필요 없는 `data/`·`tests/` |
| 이름 | 클래스명 불일치 (A) |
| import | 깨진 import(없는 모듈, 없는 이름, 점 개수 오류, `backend.` 접두어) (B), 외부 참조 목록 |
| 경로 | 데이터 경로 깨짐 (C), 실행 안내 경로 깨짐 (H) |
| 계층 | domain·use_cases의 바깥 계층 import, 프레임워크 import, 파일·네트워크 접근 (E) |

## 결과 보고 형식

1. 변경 표: `현재 경로 → 새 경로 | 클래스명 변경 | 코드 수정 내용`
2. 계층 정리: 어떤 로직·데이터 접근을 어디서 어디로 옮겼는지, 새로 만든 포트
3. 검증: audit 전/후 건수, import, 실제 API 응답 동일 여부, pytest. 기준선부터 실패하던 항목은 "기존 문제"로 구분
4. 남긴 항목과 이유

## 왜 이렇게 만들었나

| 결정 | 이유 |
|---|---|
| 파일과 코드를 함께 고친다 | 파일만 옮기면 import·데이터 경로·클래스명이 옛 위치를 가리켜 서버가 뜨지 않는다 (2026-12-21 폴더 이동 뒤 실제로 그랬다). |
| 점 개수·`parents[N]`를 표로 고정 | 지난 실행에서 상대 import 점 개수를 두 번 틀렸다. 표를 보고 쓰고, audit가 다시 잡는다. |
| 저장소는 라우터가 만들어 넣는다 | interactor가 파일을 직접 읽으면 use_cases가 adapter에 묶인다. 주입하면 저장소를 바꿔도(csv → Supabase) interactor는 그대로다. |
| 실제 API 응답을 비교 | 경로 목록만 같아도 값이 달라질 수 있다. 같은 요청의 응답이 같아야 "동작 그대로"를 증명할 수 있다. |
| 표준은 `scaffold.py` 한곳 | 새로 만들 때(`/solaude-clean`)와 고칠 때의 기준이 어긋나지 않는다. |
| 빈 것만 삭제 | 리팩터링 중 코드가 사라지는 사고가 가장 비싸다. |
