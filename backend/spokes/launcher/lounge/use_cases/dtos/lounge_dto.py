from pydantic import BaseModel


# 주소록 회원 한 명 (서버 안에서만 쓰고 응답으로 내보내지 않는다)
class LoungeMember(BaseModel):
    id: int
    name: str
    team: str | None
    is_owner: bool = False


# GET /lounge/agents 응답: 라운지 캐릭터(에이전트) 한 명
# role이 null이면 아직 역할을 정하지 않은 에이전트, path는 눌렀을 때 이동할 화면
class LoungeAgent(BaseModel):
    id: int
    name: str
    role: str | None = None
    path: str | None = None
