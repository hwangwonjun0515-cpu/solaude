from pathlib import Path
from uuid import uuid4

from ..dtos.workspace_dto import MoveRequest, WorkspaceAgent, WorkspaceFile, WorkspaceState
from ..ports.workspace_repository_port import (
    FileMissingError, InvalidFileError, MoveNotAllowedError, NotInMeetingError, UnknownAgentError, WorkspaceRepositoryPort,
)
from .lounge_interactor import ASSIGNED_AGENTS


# 회의에 올릴 수 있는 파일 (프론트 meeting-panel.tsx와 맞춘다): 피처작업에서 받는 형식과 md
# 배포 서버(Vercel)가 한 번에 받는 양이 4.5MB라서 4MB까지만 받는다
FILE_TYPES = {".csv", ".xls", ".xlsx", ".md"}
MAX_FILE_BYTES = 4 * 1024 * 1024


# 작업장: 팀원 상태 보기, 회의 참가·나가기, 회의에서 말하기·파일 주고받기, 캐릭터 옮기기(주인만). 바꾼 뒤에는 새 상태를 돌려준다
class WorkspaceInteractor:
    def __init__(self, repository: WorkspaceRepositoryPort):
        self.repository = repository

    async def get_state(self) -> WorkspaceState:
        return await self.repository.get_state()

    # 회의에 참가할 때 고를 수 있는 에이전트
    def list_agents(self) -> list[WorkspaceAgent]:
        return [WorkspaceAgent(name=agent.name, role=agent.role) for agent in ASSIGNED_AGENTS]

    async def set_meeting(self, joined: bool, agent_name: str | None) -> WorkspaceState:
        if agent_name is not None and agent_name not in {agent.name for agent in ASSIGNED_AGENTS}:
            raise UnknownAgentError("라운지에 없는 에이전트입니다.")
        if not await self.repository.set_meeting(joined, agent_name):
            raise NotInMeetingError("접속 상태를 찾지 못했습니다. 새로고침해 주세요.")
        return await self.repository.get_state()

    async def move_member(self, move: MoveRequest) -> WorkspaceState:
        if not await self.repository.move_member(move):
            raise MoveNotAllowedError("접속 중인 팀원의 캐릭터를 주인만 옮길 수 있습니다.")
        return await self.repository.get_state()

    async def send_message(self, content: str) -> WorkspaceState:
        if not await self.repository.send_message(content):
            raise NotInMeetingError("회의에 참가한 뒤 말할 수 있습니다.")
        return await self.repository.get_state()

    # 저장소에는 겹치지 않는 새 이름으로 넣고, 원래 이름은 대화에 남긴다
    async def send_file(self, filename: str, content: bytes) -> WorkspaceState:
        name = Path(filename.replace("\\", "/")).name.strip()
        extension = Path(name).suffix.lower()
        if extension not in FILE_TYPES:
            raise InvalidFileError("csv, xls, xlsx, md 파일만 올릴 수 있습니다.")
        if len(name) > 200:
            raise InvalidFileError("파일 이름은 200자까지 쓸 수 있습니다.")
        if not content:
            raise InvalidFileError("빈 파일은 올릴 수 없습니다.")
        if len(content) > MAX_FILE_BYTES:
            raise InvalidFileError("파일은 4MB까지 올릴 수 있습니다.")
        if not await self.repository.send_file(WorkspaceFile(name=name, path=f"{uuid4().hex}{extension}"), content):
            raise NotInMeetingError("회의에 참가한 뒤 파일을 올릴 수 있습니다.")
        return await self.repository.get_state()

    async def get_file(self, message_id: int) -> tuple[str, bytes]:
        file = await self.repository.get_file(message_id)
        if file is None:
            raise FileMissingError("파일을 찾을 수 없습니다. 회의에 참가 중인지 확인해 주세요.")
        return file
