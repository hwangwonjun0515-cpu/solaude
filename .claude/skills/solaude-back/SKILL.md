---
name: "solaude-back"
description: "Solaude 백엔드(FastAPI) 서버를 conda 가상환경에서 실행하는 명령어"
---
 
# solaude-back
 
## 필수 규칙 (MUST)
 
1. MUST: 프로젝트 루트에서 `backend` 폴더로 이동한 뒤 실행한다. `backend/main.py`가 없으면 멈추고 사용자에게 알린다.
2. MUST: Windows PowerShell 기준으로 실행한다. `conda init powershell`은 최초 1회만 필요하므로, 이미 초기화되어 있으면 건너뛴다.
3. MUST: `conda activate venv` 후 `conda env list`로 현재 활성 환경(*)이 `venv`인지 확인한다. 아니면 서버를 띄우지 않고 알린다. base 환경에 패키지를 설치하지 않는다.
4. MUST: 패키지 설치는 항상 `python -m pip install -r requirements.txt`로 한다. 설치 중 오류가 나면 오류 메시지를 보여주고 멈춘다.
5. MUST: 서버는 `--host 127.0.0.1 --port 8080 --reload`로 실행한다. 0.0.0.0 공개나 포트 변경은 사용자 요청이 있을 때만 한다.
6. MUST: 8080 포트가 이미 사용 중이면 프로세스를 강제 종료하지 말고, 사용 중인 프로세스를 알려주고 사용자에게 확인한다.
7. MUST: .env 같은 비밀 값은 출력하거나 수정하지 않는다.
8. MUST: 실행 후 `http://127.0.0.1:8080/docs` 접속 주소와 성공 여부를 한두 줄로 보고한다.
 
## 실행 순서
 
```powershell
cd backend
conda init powershell   # 최초 1회만
& "$(conda info --base)\shell\condabin\conda-hook.ps1"
conda activate venv
conda env list          # venv에 * 표시 확인
python -m pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8080 --reload
```