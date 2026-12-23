from ..dtos.workspace_dto import WorkspaceState
from ..ports.workspace_repository_port import NotInMeetingError, WorkspaceRepositoryPort


# 작업장: 팀원 상태 보기, 회의 참가·나가기, 회의에서 말하기. 바꾼 뒤에는 새 상태를 돌려준다
class WorkspaceInteractor:
    def __init__(self, repository: WorkspaceRepositoryPort):
        self.repository = repository

    async def get_state(self) -> WorkspaceState:
        return await self.repository.get_state()

    async def set_meeting(self, joined: bool) -> WorkspaceState:
        if not await self.repository.set_meeting(joined):
            raise NotInMeetingError("접속 상태를 찾지 못했습니다. 새로고침해 주세요.")
        return await self.repository.get_state()

    async def send_message(self, content: str) -> WorkspaceState:
        if not await self.repository.send_message(content):
            raise NotInMeetingError("회의에 참가한 뒤 말할 수 있습니다.")
        return await self.repository.get_state()
