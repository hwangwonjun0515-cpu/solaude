from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


# 우리 팀원 한 명과 지금 상태
class WorkspaceMember(BaseModel):
    id: int
    name: str
    team: str
    is_leader: bool
    is_me: bool
    is_online: bool
    in_meeting: bool
    agent_name: str | None = None  # 라운지 에이전트로 회의에 참가 중이면 그 이름


class WorkspaceMessage(BaseModel):
    id: int
    name: str
    agent_name: str | None = None
    content: str
    created_at: datetime
    is_me: bool
    file_name: str | None = None  # 있으면 파일 대화이고 content는 비어 있다
    file_size: int | None = None


# 저장소에 있는 파일 한 개의 이름과 위치 (서버 안에서만 쓴다)
class WorkspaceFile(BaseModel):
    name: str
    path: str


# 주인이 캐릭터를 옮긴 기록 한 번: 높이 height에서 (x, z) 자리에 내려놓았다
class WorkspaceMove(BaseModel):
    id: int
    member_id: int
    x: float
    z: float
    height: float


# GET /workspace/state 응답: messages는 회의에 참가 중일 때만 채워진다
class WorkspaceState(BaseModel):
    members: list[WorkspaceMember]
    messages: list[WorkspaceMessage]
    moves: list[WorkspaceMove] = []  # 최근 몇 초 동안의 기록만


# GET /workspace/agents 응답: 회의에 참가할 때 고를 수 있는 에이전트 한 명
class WorkspaceAgent(BaseModel):
    name: str
    role: str


class MeetingRequest(BaseModel):
    joined: bool
    agent_name: str | None = None  # 어떤 에이전트로 참가할지. null이면 본인 이름으로 참가한다


# 값의 범위는 작업장 바닥 크기와 들 수 있는 높이보다 조금 넉넉하다
class MoveRequest(BaseModel):
    member_id: int
    x: float = Field(ge=-15, le=15)
    z: float = Field(ge=-15, le=15)
    height: float = Field(ge=0, le=10)


class MessageRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    content: str = Field(min_length=1, max_length=500)
