from typing import NamedTuple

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
]


# 라운지 캐릭터는 모두 에이전트다. 역할을 정한 에이전트가 목록 앞자리부터 대신하고, 나머지는 이름만 남아 있다
class LoungeInteractor:
    def __init__(self, repository: LoungeRepositoryPort):
        self.repository = repository

    async def list_agents(self) -> list[LoungeAgent]:
        members = await self.repository.list_members()
        assigned = [
            LoungeAgent(id=member.id, name=agent.name, role=agent.role, path=agent.path)
            for member, agent in zip(members, ASSIGNED_AGENTS)
        ]
        return assigned + [LoungeAgent(id=member.id, name=member.name) for member in members[len(assigned):]]
