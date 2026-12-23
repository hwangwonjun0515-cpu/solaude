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


# GET /workspace/state 응답: messages는 회의에 참가 중일 때만 채워진다
class WorkspaceState(BaseModel):
    members: list[WorkspaceMember]
    messages: list[WorkspaceMessage]


class MeetingRequest(BaseModel):
    joined: bool
    agent_name: str | None = None  # 주인만: 어떤 에이전트로 참가할지


class MessageRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    content: str = Field(min_length=1, max_length=500)
