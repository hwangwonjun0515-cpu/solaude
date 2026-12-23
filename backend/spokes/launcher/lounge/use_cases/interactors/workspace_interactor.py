from ..dtos.workspace_dto import MoveRequest, WorkspaceState
from ..ports.workspace_repository_port import AgentNotAllowedError, MoveNotAllowedError, NotInMeetingError, UnknownAgentError, WorkspaceRepositoryPort
from .lounge_interactor import ASSIGNED_AGENTS


# 작업장: 팀원 상태 보기, 회의 참가·나가기, 회의에서 말하기, 캐릭터 옮기기(주인만). 바꾼 뒤에는 새 상태를 돌려준다
class WorkspaceInteractor:
    def __init__(self, repository: WorkspaceRepositoryPort):
        self.repository = repository

    async def get_state(self) -> WorkspaceState:
        return await self.repository.get_state()

    async def set_meeting(self, joined: bool, agent_name: str | None) -> WorkspaceState:
        if agent_name is not None:
            if agent_name not in {agent.name for agent in ASSIGNED_AGENTS}:
                raise UnknownAgentError("라운지에 없는 에이전트입니다.")
            # 팀장(is_leader)은 users.is_owner, 곧 주인이다
            if not any(member.is_me and member.is_leader for member in (await self.repository.get_state()).members):
                raise AgentNotAllowedError("에이전트로 참가하는 것은 주인만 할 수 있습니다.")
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
