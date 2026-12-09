---
name: "solaude-front"
description: "Solaude 프론트엔드(Next.js) 개발 서버를 실행하는 명령어"
---
 
# solaude-front
 
## 필수 규칙 (MUST)
 
1. MUST: 프로젝트 루트에서 `frontend` 폴더로 이동한 뒤 실행한다. `frontend/package.json`이 없으면 멈추고 사용자에게 알린다.
2. MUST: `npm ci`는 `package-lock.json`이 있을 때만 쓴다. 없으면 `npm install`로 대신하지 말고 사용자에게 먼저 확인한다.
3. MUST: `npm ci`가 실패하면 오류 메시지를 보여주고 멈춘다. lock 파일을 임의로 삭제하거나 수정하지 않는다.
4. MUST: Node.js 버전을 `node -v`로 확인하고, Next.js 요구 버전(18.18 이상)보다 낮으면 알린다.
5. MUST: 개발 서버는 `npm run dev`로만 실행한다. 사용자 요청 없이 `npm run build`나 `npm start`로 바꾸지 않는다.
6. MUST: 3000 포트가 이미 사용 중이면 프로세스를 강제 종료하지 말고, 사용 중인 프로세스를 알려주고 확인한다.
7. MUST: 백엔드 주소는 `.env.local`의 값(기본 `http://127.0.0.1:8080`)을 사용하며, 비밀 값은 출력하거나 수정하지 않는다.
8. MUST: 실행 후 접속 주소(`http://localhost:3000`)와 성공 여부를 한두 줄로 보고한다.
 
## 실행 순서
 
```powershell
cd frontend
node -v
npm ci
npm run dev
```