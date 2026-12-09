---
name: "solaude-git"
description: "커밋 메시지를 변경 내용에 맞게 자동 생성하고 GitHub에 업로드한다."
---
 
# git-push
 
## 필수 규칙 (MUST)
 
1. MUST: `$message`는 고정 문자열을 쓰지 않는다. 매번 `git status`와 `git diff --staged`(스테이징이 비었으면 `git diff`)를 읽고, 실제 변경 내용에 맞게 Claude가 새로 작성한다.
2. MUST: 이전 커밋과 같은 메시지를 재사용하지 않는다. `git log -5 --oneline`으로 최근 메시지를 확인하고 겹치면 다르게 쓴다.
3. MUST: 메시지 형식은 `<타입>: <한 줄 요약>` 이다. 타입은 feat, fix, docs, style, refactor, test, chore 중 하나다. 요약은 한국어 50자 이내, 무엇을 왜 바꿨는지 담는다.
4. MUST: 변경 파일이 여러 영역이면 빈 줄 뒤 본문에 `- ` 목록으로 주요 변경을 적는다.
5. MUST: 변경 사항이 없으면 커밋하지 않고 "커밋할 변경이 없습니다"라고 알린다.
6. MUST: .env, 키, 비밀번호 같은 민감 파일이 포함되면 멈추고 사용자에게 확인한다.
 
## 실행 순서
 
```bash
git status
git diff --staged   # 비어 있으면 git add -A 후 다시 확인
git log -5 --oneline
# 위 내용을 바탕으로 $message 생성
git commit -m "$message"
git push
```
 
## 완료 보고
 
사용한 커밋 메시지와 push 결과(브랜치, 성공 여부)를 한두 줄로 알린다.