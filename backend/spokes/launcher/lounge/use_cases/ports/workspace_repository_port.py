from abc import ABC, abstractmethod

from ..dtos.workspace_dto import WorkspaceState


class WorkspaceError(RuntimeError):
    """작업장 정보를 읽거나 바꾸지 못했을 때"""


class NotInMeetingError(RuntimeError):
    """접속이 끝났거나 회의에 참가하지 않은 사람이 요청했을 때"""


class WorkspaceRepositoryPort(ABC):
    @abstractmethod
    async def get_state(self) -> WorkspaceState:
        ...

    # 접속 중이 아니면 False
    @abstractmethod
    async def set_meeting(self, joined: bool) -> bool:
        ...

    # 회의에 참가 중이 아니면 False
    @abstractmethod
    async def send_message(self, content: str) -> bool:
        ...
