---
name: "solaude-clean"
description: "Solaude 백엔드 기능 폴더(backend/spokes 아래)에 헥사고날 + 클린 + DDD 뼈대(adapter·domain·use_cases)를 만드는 명령어"
---

# solaude-clean

사용자가 먼저 만든 기능 폴더 경로를 인자로 받는다. 예: `/solaude-clean backend/spokes/abc`

`backend/spokes/workspace/titanic`, `backend/spokes/workspace/seoul`, `backend/spokes/geust/persona` 세 기능이 함께 쓰는 구조를 뽑아 만든 뼈대다.

## 필수 규칙 (MUST)

1. MUST: 인자는 `backend/spokes/` 아래에 **이미 있는** 폴더여야 한다 (깊이는 상관없음. 예: `backend/spokes/geust/persona`). 없으면 만들지 않고 "폴더를 먼저 만드세요"라고 알린다.
2. MUST: 기능 이름 = 폴더 이름이며 snake_case여야 한다. 아니면 만들지 않고 알린다.
3. MUST: 직접 파일을 만들지 않고 `scripts/scaffold.py`를 실행한다. 폴더·파일 목록은 스크립트의 `LAYOUT`, `FILES` 한곳에서만 관리한다.
4. MUST: 기능 폴더를 포함한 **모든 폴더**에 빈 `__init__.py`를 만든다. (예외: `data/`는 데이터 파일을 두는 곳이라 패키지가 아니다)
5. MUST: 기능 파일에는 파일명을 PascalCase로 바꾼 클래스와 `__init__` + `pass`만 넣는다. 예: `abc_dto.py` → `class AbcDto:`
6. MUST: 이미 있는 파일은 덮어쓰지 않는다. 건너뛴 파일(`SKIPPED`)은 결과 보고에 적는다.
7. MUST: 뼈대 외의 코드(라우터 등록, 메서드, import, `main.py` 수정)는 추가하지 않는다. 사용자가 요청하거나 승인할 때만 추가한다.
8. MUST: **`data/`·`tests/` 폴더는 필요할 때만 만든다.** 기본 실행은 두 폴더를 만들지 않는다.
   - `data/`: 그 기능에 데이터셋(csv·xlsx·json 등)이 있거나 사용자가 넣겠다고 할 때만 `--with data`
   - `tests/`: 그 기능에 지금 작성할 테스트가 있을 때만 `--with tests`
   - 데이터셋도 테스트도 없으면 `--with`를 붙이지 않는다. 판단이 안 되면 만들지 않고, 결과 보고에 "필요하면 `--with data tests`로 추가"라고 적는다.
9. MUST: 만든 뒤 `venv`에서 새 파일 import와 `main.py` import를 확인하고, 만든 구조와 확인 결과를 보고한다.

## 만들어지는 구조 (`abc` 예시)

```text
abc/
├─ adapter/
│  ├─ inbound/
│  │  ├─ agent/        abc_agent_controller.py, abc_agent_keywords.py, abc_agent_presenter.py
│  │  └─ api/v1/
│  │     ├─ presenter/   abc_presenter.py
│  │     ├─ router/      abc_router.py
│  │     ├─ schema/      abc_schema.py
│  │     └─ view_model/  abc_view_model.py
│  └─ outbound/
│     ├─ mapper/       abc_mapper.py
│     ├─ orm/          abc_orm.py
│     └─ repository/   supabase_abc_repository.py
├─ domain/
│  ├─ constants/       (빈 폴더)
│  ├─ entities/        abc_entity.py
│  ├─ strategies/      (빈 폴더)
│  └─ vos/             (빈 폴더)
├─ use_cases/
│  ├─ dtos/            abc_dto.py
│  ├─ interactors/     abc_interactor.py
│  └─ ports/           abc_input_port.py, abc_output_port.py, abc_repository_port.py
├─ data/               --with data 일 때만 (데이터셋이 있을 때, __init__.py 없음)
└─ tests/              --with tests 일 때만 (테스트가 있을 때)
※ data/를 뺀 모든 폴더에 __init__.py
```

## 실행 순서

```powershell
# 뼈대 생성은 저장소 루트에서 한다 (인자가 저장소 기준 경로).
# import 확인은 backend 폴더에서 한다. Vercel이 backend 폴더를 루트로 올리므로 main.py가 shared.·spokes. 경로로 import한다.
cd C:\Users\hi\Documents\Solaude
& "$(conda info --base)\shell\condabin\conda-hook.ps1"
conda activate venv

# 1. 뼈대 생성 (인자 경로를 그대로 넘긴다). data/·tests/는 만들지 않는다
python .claude/skills/solaude-clean/scripts/scaffold.py --target backend/spokes/abc
#    데이터셋이 있거나 테스트를 쓸 때만 필요한 것을 붙인다
# python .claude/skills/solaude-clean/scripts/scaffold.py --target backend/spokes/abc --with data tests

# 2. 새 파일 확인: backend 폴더에서 기능 폴더의 모든 .py를 import하고 클래스 객체까지 만들어 본다 (경로는 backend/ 기준)
cd backend
python -c "import importlib, pathlib, sys; t = pathlib.Path(sys.argv[1]); [getattr(importlib.import_module('.'.join(p.with_suffix('').parts)), ''.join(s.capitalize() for s in p.stem.split('_') if s))() for p in t.rglob('*.py') if p.name != '__init__.py' and '__pycache__' not in p.parts]; print('import OK')" spokes/abc

# 3. 회귀 확인: 기존 서버가 그대로 뜨는지 (배포와 같은 기준: backend 폴더가 루트)
python -c "import main; print('main OK')"
cd ..
```

## 왜 이렇게 만들었나

| 결정 | 이유 |
|---|---|
| 세 기능의 공통 부분만 넣었다 | `grpc/`·`websocket/`은 titanic·seoul에만 있고 비어 있다. `builder/`·`handler/`·`service/`는 seoul에만 있다. 필요한 기능에서만 직접 추가한다. |
| `data/`·`tests/`는 필요할 때만 | 데이터셋도 테스트도 없는 기능(로그인, 메일 등)에 빈 폴더만 쌓인다. 쓸 일이 생길 때 `--with`로 만든다. |
| `vos/`·`constants/`·`strategies/`는 빈 폴더 | 안에 들어갈 파일 이름이 기능마다 다르다 (예: `age_vo.py`, `cctv_vo.py`). 이름을 추측해 만들지 않는다. |
| 사용자가 폴더를 먼저 만든다 | 경로 오타로 엉뚱한 곳에 폴더가 생기는 일을 막는다. 없는 경로면 바로 실패한다. |
| 쓰기 전에 전부 검사한다 | 중간에 실패해서 일부만 생기는 일이 없게, 충돌·문법을 먼저 확인한 뒤 한 번에 만든다. |
| 있는 파일은 건너뛴다 | 같은 명령을 다시 돌려도 기존 코드가 안전하다(멱등성). |
| 클래스 이름 규칙이 `scaffold_watcher.py`와 같다 | 스킬로 만들든 VS Code에서 만들든 결과가 같다. 스킬이 만든 파일은 내용이 있어서 감시 도구가 건드리지 않는다. |
