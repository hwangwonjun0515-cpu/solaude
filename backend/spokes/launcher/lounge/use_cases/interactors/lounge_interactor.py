from typing import NamedTuple

from shared.auth.service.auth_service import WORKSPACE_TEAM

from ..dtos.lounge_dto import LoungeAgent
from ..ports.lounge_repository_port import LoungeRepositoryPort


class AssignedAgent(NamedTuple):
    name: str
    role: str
    path: str | None = None  # 작업 화면이 생기면 주소를 넣는다


# 역할을 정한 에이전트. 여기에 한 줄 추가하면 라운지 캐릭터가 한 명씩 바뀐다
ASSIGNED_AGENTS = [
    AssignedAgent("saju", "사주 관리", "/admin/saju"),
    AssignedAgent("메일 관리자", "메일 관리", "/admin/mail"),
    AssignedAgent("퍼블리셔", "화면 디자인"),
    AssignedAgent("디벨로퍼", "기능 개발"),
    AssignedAgent("아키텍트", "구조 설계"),
    AssignedAgent("DBA", "DB 관리"),
    AssignedAgent("데브1", "개발 1"),
    AssignedAgent("데브2", "개발 2"),
    AssignedAgent("게이머", "게임 개발실", "/admin/game-lab"),
]


# 역할을 정한 에이전트가 회원 목록 앞자리부터 대신하고, 나머지는 이름만 남아 있다
# 주인 본인의 아바타는 에이전트가 몇 명이 되어도 바꾸지 않는다. 우리 팀원은 작업장에만 나오고 라운지에는 없다
class LoungeInteractor:
    def __init__(self, repository: LoungeRepositoryPort):
        self.repository = repository

    async def list_agents(self) -> list[LoungeAgent]:
        members = [member for member in await self.repository.list_members() if member.is_owner or member.team != WORKSPACE_TEAM]
        replaceable = [member.id for member in members if not member.is_owner]
        assigned = dict(zip(replaceable, ASSIGNED_AGENTS))
        return [
            LoungeAgent(id=member.id, name=agent.name, role=agent.role, path=agent.path)
            if (agent := assigned.get(member.id))
            else LoungeAgent(id=member.id, name=member.name)
            for member in members
        ]
