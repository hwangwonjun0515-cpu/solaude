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


class WorkspaceMessage(BaseModel):
    id: int
    name: str
    content: str
    created_at: datetime
    is_me: bool


# GET /workspace/state 응답: messages는 회의에 참가 중일 때만 채워진다
class WorkspaceState(BaseModel):
    members: list[WorkspaceMember]
    messages: list[WorkspaceMessage]


class MeetingRequest(BaseModel):
    joined: bool


class MessageRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    content: str = Field(min_length=1, max_length=500)
