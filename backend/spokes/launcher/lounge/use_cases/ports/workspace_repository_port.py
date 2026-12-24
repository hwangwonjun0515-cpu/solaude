from abc import ABC, abstractmethod

from ..dtos.workspace_dto import MoveRequest, WorkspaceFile, WorkspaceState


class WorkspaceError(RuntimeError):
    """작업장 정보를 읽거나 바꾸지 못했을 때"""


class NotInMeetingError(RuntimeError):
    """접속이 끝났거나 회의에 참가하지 않은 사람이 요청했을 때"""


class UnknownAgentError(RuntimeError):
    """라운지에 없는 에이전트를 골랐을 때"""


class InvalidFileError(RuntimeError):
    """받을 수 없는 형식이거나 크기인 파일"""


class FileMissingError(RuntimeError):
    """파일이 없거나 회의에 참가하지 않은 사람이 받으려 했을 때"""


class MoveNotAllowedError(RuntimeError):
    """주인이 아니거나, 접속 중이 아닌 캐릭터를 옮기려 했을 때"""


class WorkspaceRepositoryPort(ABC):
    @abstractmethod
    async def get_state(self) -> WorkspaceState:
        ...

    # 접속 중이 아니면 False
    @abstractmethod
    async def set_meeting(self, joined: bool, agent_name: str | None) -> bool:
        ...

    # 주인이 아니거나 대상이 접속 중인 팀원이 아니면 False
    @abstractmethod
    async def move_member(self, move: MoveRequest) -> bool:
        ...

    # 회의에 참가 중이 아니면 False
    @abstractmethod
    async def send_message(self, content: str) -> bool:
        ...

    # 회의에 참가 중이 아니면 False
    @abstractmethod
    async def send_file(self, file: WorkspaceFile, content: bytes) -> bool:
        ...

    # 회의에 참가 중이 아니거나 파일이 없으면 None
    @abstractmethod
    async def get_file(self, message_id: int) -> tuple[str, bytes] | None:
        ...
