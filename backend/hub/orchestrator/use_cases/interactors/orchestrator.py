import re

from pydantic import ValidationError

from spokes.admin.mail.use_cases.dtos.mail_dto import MailDraft
from spokes.launcher.lounge.use_cases.dtos.game_lab_dto import GameLabRoutineRequest

from ..ports.orchestrator_input_port import OrchestratorInputPort, OrchestratorRequest
from ..ports.orchestrator_output_port import AgentError, AgentPort, OrchestratorOutputPort, OrchestratorReply

MAIL_AGENT = "메일 관리자"
GAME_AGENT = "게이머"

# 실제로 일할 수 있는 에이전트와 맡길 수 있는 일. 일이 늘면 여기와 run()에 추가한다
TASK_AGENTS = {
    "list_mails": MAIL_AGENT,
    "read_mail": MAIL_AGENT,
    "list_contacts": MAIL_AGENT,
    "draft_mail": MAIL_AGENT,
    "get_routine": GAME_AGENT,
    "draft_routine": GAME_AGENT,
}


# 말을 듣고 → AI로 담당자를 고르고 → 그 에이전트의 기존 기능을 부르고 → 결과를 정리한다
# 메일 발송과 루틴 저장은 여기서 하지 않는다. 초안만 돌려주고, 주인이 화면에서 확인해야 기존 API가 실행한다
class Orchestrator(OrchestratorInputPort):
    def __init__(self, agents: AgentPort, presenter: OrchestratorOutputPort):
        self.agents = agents
        self.presenter = presenter

    async def handle(self, request: OrchestratorRequest) -> OrchestratorReply:
        turns = [{"role": turn.role, "content": turn.text} for turn in request.history]
        while turns and turns[0]["role"] != "user":  # AI와의 대화는 사용자 말로 시작해야 한다
            turns.pop(0)
        turns.append({"role": "user", "content": request.message})

        agent_name = None
        try:
            choice = await self.agents.choose(turns)
            if choice.task is None:
                return self.presenter.talk(choice.text)
            agent_name = TASK_AGENTS.get(choice.task)
            return await self.run(choice.task, choice.arguments)
        except AgentError as error:
            return self.presenter.failure(agent_name, str(error))

    async def run(self, task: str, arguments: dict) -> OrchestratorReply:
        match task:
            case "list_mails":
                return self.presenter.mails(await self.agents.list_mails(max(1, arguments["page"])))
            case "read_mail":
                return await self.read_mail(arguments["uid"], arguments["summarize"])
            case "list_contacts":
                return self.presenter.contacts(await self.agents.list_contacts())
            case "draft_mail":
                return await self.draft_mail(arguments)
            case "get_routine":
                return self.presenter.routine(await self.agents.get_routine())
            case "draft_routine":
                try:
                    return self.presenter.routine_draft(GameLabRoutineRequest(content=arguments["content"]))
                except ValidationError as error:
                    raise AgentError("루틴은 1자 이상 5000자 이하로 써야 합니다. 내용을 다시 알려 주세요.") from error
        raise AgentError("아직 할 수 없는 일입니다.")

    async def read_mail(self, uid: str, summarize: bool) -> OrchestratorReply:
        if not re.fullmatch(r"[0-9]{1,12}", uid):
            raise AgentError("어떤 메일인지 찾지 못했습니다. 메일 목록을 먼저 보여 달라고 해 주세요.")
        mail = await self.agents.get_mail(uid)
        if summarize:
            return self.presenter.mail_summary(mail, await self.agents.summarize(mail))
        return self.presenter.mail(mail)

    # 받는 사람을 이름으로 말하면 주소록에서 이메일을 찾는다 (주소록은 AI로 보내지 않는다)
    async def draft_mail(self, arguments: dict) -> OrchestratorReply:
        to = arguments["to"].strip()
        if "@" not in to:
            emails = [contact.email for contact in await self.agents.list_contacts() if contact.name == to and contact.email]
            if len(emails) != 1:
                raise AgentError(f"주소록에서 '{to}' 님을 한 명으로 찾지 못했습니다. 이메일 주소로 알려 주세요.")
            to = emails[0].strip()
        try:
            draft = MailDraft(to=to, subject=arguments["subject"], content=arguments["content"])
        except ValidationError as error:
            raise AgentError("받는 사람, 제목, 내용을 다시 확인해 주세요.") from error
        return self.presenter.mail_draft(draft)
