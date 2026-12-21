---
name: "solaude-mvc"
description: "Solaude 백엔드(FastAPI)에 새 모듈의 MVC 뼈대(controller·model·service)를 만드는 명령어"
---
 
# solaude-mvc
 
인자로 `backend` 아래 모듈 폴더 경로를 받는다. 예: `/solaude-mvc C:\Users\hi\Documents\Solaude\backend\admin`
 
## 필수 규칙 (MUST)
 
1. MUST: 인자 경로는 `backend/` 바로 아래 폴더여야 한다. `backend` 밖이거나 더 깊은 경로면 만들지 않고 사용자에게 알린다. 폴더가 없으면 새로 만든다.
2. MUST: 모듈 이름은 폴더 이름이며 snake_case여야 한다. 아니면 만들지 않고 사용자에게 알린다.
3. MUST: 아래 5개 파일만 만든다. 클래스명은 `.claude/rules/naming_convention.md`대로 파일명을 PascalCase로 바꾼 것이다.
   - `controller/<name>_controller.py`: 빈 파일 (컨트롤러는 클래스 뼈대를 만들지 않음)
   - `model/__init__.py`, `service/__init__.py`: 빈 파일
   - `model/<name>_model.py`: `class <Name>Model:` + `__init__` + `pass`
   - `service/<name>_service.py`: `class <Name>Service:` + `__init__` + `pass`
4. MUST: `__init__.py`는 `model/`과 `service/`에만 만든다. 모듈 최상위 폴더와 `controller/`에는 만들지 않는다.
5. MUST: 이미 있는 파일은 덮어쓰지 않는다. 건너뛴 파일은 결과 보고에 적는다.
6. MUST: 뼈대 외의 코드(라우터, 메서드, import, `main.py` 등록)는 추가하지 않는다. 사용자가 요청하거나 승인할 때만 추가한다.
7. MUST: `templates/`의 `.dart.tmpl` 파일은 Flutter용이라 쓰지 않는다.
8. MUST: 만든 뒤 `venv`에서 세 파일의 import와 `main.py` import가 되는지 확인하고, 만든 폴더 구조와 확인 결과를 보고한다.
 
## 실행 순서
 
```powershell
# --- 1. 환경 준비 ---------------------------------------------------------
# backend가 import 기준 폴더다. main.py와 같은 위치에서 돌려야 "import admin..."이 실제 서버와 똑같이 동작한다.
cd backend

# PowerShell은 conda activate를 바로 못 쓴다. conda 훅을 먼저 불러와야 활성화가 된다.
& "$(conda info --base)\shell\condabin\conda-hook.ps1"

# 서버(uvicorn)가 도는 환경과 같은 곳에서 확인해야 한다. base에도 패키지가 있을 수 있지만 버전이 다르면
# "확인할 땐 됐는데 서버에선 안 됨"이 생긴다. 확인 환경 = 실행 환경.
conda activate venv

# --- 2. 이름 정하기 -------------------------------------------------------
# 인자 경로의 마지막 폴더 이름. 이 값 하나로 폴더·파일·클래스 이름이 전부 정해진다. (이름 불일치 실수 방지)
$name = "admin"

# snake_case → PascalCase 변환. 예: user_profile → UserProfile
# Where-Object { $_ } 는 "a__b"처럼 밑줄이 겹칠 때 생기는 빈 조각을 버린다.
# (tools/scaffold_watcher.py의 class_name()과 같은 규칙이라 VS Code로 만들든 스킬로 만들든 결과가 같다)
$class = -join ($name -split "_" | Where-Object { $_ } | ForEach-Object { $_.Substring(0,1).ToUpper() + $_.Substring(1) })

# --- 3. 폴더 만들기 -------------------------------------------------------
# -Force: 폴더가 이미 있어도 에러 없이 넘어간다. 기존 모듈에 다시 돌려도 안전하게 하려는 것.
# Out-Null: 생성된 폴더 정보가 길게 찍히는 걸 숨긴다. 결과는 아래 "생성:" 줄로 따로 보고한다.
New-Item -ItemType Directory -Force "$name\controller", "$name\model", "$name\service" | Out-Null

# --- 4. 만들 파일 목록 ----------------------------------------------------
# "경로 = 내용" 표로 한곳에 모아 둔다. 파일을 늘리거나 줄일 때 여기만 고치면 된다.
# [ordered]: 적은 순서대로 만들고 보고하려고. 일반 @{}는 순서가 뒤섞인다.
$files = [ordered]@{
  # 컨트롤러는 빈 파일. FastAPI는 클래스가 아니라 router = APIRouter() 방식이라 뼈대를 넣지 않는다.
  "$name\controller\${name}_controller.py" = ""
  # __init__.py는 model·service에만. 최상위·controller는 없어도 import된다 (파이썬 3.3+ 네임스페이스 패키지).
  "$name\model\__init__.py"                = ""
  # `n = 줄바꿈(LF). 파이썬은 LF·CRLF 둘 다 읽고, 커밋할 때는 git이 줄바꿈을 맞춰 준다.
  "$name\model\${name}_model.py"           = "class ${class}Model:`n    def __init__(self):`n        pass`n"
  "$name\service\__init__.py"              = ""
  "$name\service\${name}_service.py"       = "class ${class}Service:`n    def __init__(self):`n        pass`n"
}

# --- 5. 파일 쓰기 ---------------------------------------------------------
foreach ($path in $files.Keys) {
  # 이미 있으면 절대 덮어쓰지 않는다. 작업 중인 코드를 날리는 사고가 제일 비싸다.
  if (Test-Path $path) { "건너뜀(이미 있음): $path"; continue }
  # Set-Content/Out-File 대신 WriteAllText를 쓰는 이유:
  # PowerShell 5.1의 -Encoding utf8은 파일 앞에 BOM(보이지 않는 3바이트)을 붙인다.
  # 파이썬은 읽을 수 있지만 diff·다른 도구에서 첫 줄이 이상하게 보이고 기존 파일과 인코딩이 달라진다.
  # WriteAllText는 BOM 없는 UTF-8로 쓴다.
  [IO.File]::WriteAllText((Join-Path (Get-Location) $path), $files[$path])
  "생성: $path"
}

# --- 6. 검증 --------------------------------------------------------------
# 1) 새 모듈 확인: import만 하지 않고 객체까지 만들어 본다. 클래스 이름 오타나 문법 오류를 여기서 잡는다.
python -c "import $name.controller.${name}_controller; from $name.model.${name}_model import ${class}Model; from $name.service.${name}_service import ${class}Service; ${class}Model(); ${class}Service(); print('import OK')"
# 2) 회귀 확인: 새 폴더 때문에 기존 서버(main.py)가 안 뜨는 일이 없는지 본다. (예: 기존 모듈과 이름 충돌)
python -c "import main; print('main OK')"
```
 
## 왜 이렇게 만들었나
 
| 결정 | 이유 |
|---|---|
| 뼈대만 만들고 로직은 안 넣는다 | 스킬이 추측으로 코드를 넣으면 리뷰할 게 늘고 틀린 코드가 섞인다. 구조만 잡고 내용은 요구사항이 정해진 뒤 채운다. (`naming_convention.md` 4번) |
| 이름은 `$name` 하나에서 전부 파생 | 폴더 `admin`, 파일 `admin_model.py`, 클래스 `AdminModel`이 어긋나는 실수가 구조적으로 안 생긴다. |
| 있는 파일은 건너뛴다 | 같은 명령을 여러 번 돌려도 결과가 같다(멱등성). 실수로 다시 돌려도 기존 코드가 안전하다. |
| `__init__.py`는 model·service에만 | 팀 규칙. 파이썬 3.3부터 `__init__.py` 없이도 폴더를 패키지로 import할 수 있어서, 꼭 필요한 곳에만 둔다. |
| 컨트롤러는 빈 파일 | FastAPI 라우터는 클래스가 아니라 `router = APIRouter()` 모듈 방식이다. 클래스 뼈대를 넣으면 오히려 지워야 한다. |
| BOM 없는 UTF-8 | 기존 파일과 인코딩을 맞춰 diff·다른 도구에서 첫 줄에 보이지 않는 문자가 끼지 않게 한다. |
| 검증을 두 번 한다 | "새 것이 되는가"와 "기존 것이 안 깨졌는가"는 다른 질문이다. 실무에서는 둘 다 확인해야 완료다. |
| VS Code 감시 도구와 충돌 없음 | `scaffold_watcher.py`는 빈 파일만 채우고 `*_controller.py`·`__init__.py`는 건너뛴다. 스킬이 만든 model·service는 이미 내용이 있어서 감시 도구가 건드리지 않는다. |
