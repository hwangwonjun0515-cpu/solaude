from abc import ABC, abstractmethod
from typing import NamedTuple

from pydantic import BaseModel

from spokes.admin.mail.use_cases.dtos.mail_dto import Contact, MailDetail, MailDraft, MailPage
from spokes.launcher.lounge.use_cases.dtos.game_lab_dto import GameLabRoutine, GameLabRoutineRequest


# POST /orchestrator/messages 응답
# detail은 화면에만 보여 준다. 다음 대화의 history에 넣지 않으므로 메일 본문·주소가 AI로 다시 가지 않는다
# mail_draft·routine_draft가 있으면 아직 실행하지 않은 일이다. 화면에서 확인을 누르면 기존 API가 실행한다
class OrchestratorReply(BaseModel):
    agent_name: str | None = None  # 처리한 에이전트. null이면 오케스트레이터가 직접 답했다
    message: str
    detail: str | None = None
    mail_draft: MailDraft | None = None
    routine_draft: GameLabRoutineRequest | None = None


class AgentError(RuntimeError):
    """AI나 에이전트를 부르지 못했을 때. 메시지는 화면에 그대로 보여 준다"""


# AI가 고른 일. task가 None이면 맞는 에이전트가 없어서 text로 되묻거나 안내한다
class Choice(NamedTuple):
    task: str | None
    arguments: dict
    text: str


# 오케스트레이터가 부르는 AI와 에이전트들의 기존 기능. 실패하면 AgentError
class AgentPort(ABC):
    @abstractmethod
    async def choose(self, turns: list[dict[str, str]]) -> Choice: ...

    @abstractmethod
    async def summarize(self, mail: MailDetail) -> str: ...

    @abstractmethod
    async def list_mails(self, page: int) -> MailPage: ...

    @abstractmethod
    async def get_mail(self, uid: str) -> MailDetail: ...

    @abstractmethod
    async def list_contacts(self) -> list[Contact]: ...

    @abstractmethod
    async def get_routine(self) -> GameLabRoutine: ...


# 결과를 화면에 보여 줄 말로 바꾼다
class OrchestratorOutputPort(ABC):
    @abstractmethod
    def talk(self, text: str) -> OrchestratorReply: ...

    @abstractmethod
    def failure(self, agent_name: str | None, reason: str) -> OrchestratorReply: ...

    @abstractmethod
    def mails(self, page: MailPage) -> OrchestratorReply: ...

    @abstractmethod
    def mail(self, mail: MailDetail) -> OrchestratorReply: ...

    @abstractmethod
    def mail_summary(self, mail: MailDetail, summary: str) -> OrchestratorReply: ...

    @abstractmethod
    def contacts(self, contacts: list[Contact]) -> OrchestratorReply: ...

    @abstractmethod
    def mail_draft(self, draft: MailDraft) -> OrchestratorReply: ...

    @abstractmethod
    def routine(self, routine: GameLabRoutine) -> OrchestratorReply: ...

    @abstractmethod
    def routine_draft(self, draft: GameLabRoutineRequest) -> OrchestratorReply: ...
