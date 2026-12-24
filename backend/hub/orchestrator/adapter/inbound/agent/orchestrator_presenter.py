from spokes.admin.mail.use_cases.dtos.mail_dto import Contact, MailDetail, MailDraft, MailPage
from spokes.launcher.lounge.use_cases.dtos.game_lab_dto import GameLabRoutine, GameLabRoutineRequest

from ....use_cases.interactors.orchestrator import GAME_AGENT, MAIL_AGENT
from ....use_cases.ports.orchestrator_output_port import OrchestratorOutputPort, OrchestratorReply


# 에이전트의 결과를 대화창에 보여 줄 한국어 문장으로 바꾼다
class OrchestratorPresenter(OrchestratorOutputPort):
    def talk(self, text: str) -> OrchestratorReply:
        return OrchestratorReply(message=text or "어떤 일을 도와드릴까요? 조금 더 자세히 말씀해 주세요.")

    def failure(self, agent_name: str | None, reason: str) -> OrchestratorReply:
        return OrchestratorReply(agent_name=agent_name, message=reason)

    # 메일 번호는 "그 메일 읽어 줘"라고 이어 말할 때 AI가 메일을 가리키는 데 쓴다
    def mails(self, page: MailPage) -> OrchestratorReply:
        if not page.mails:
            return OrchestratorReply(agent_name=MAIL_AGENT, message="보여 드릴 메일이 없습니다.")
        lines = [
            f"{order}. {mail.subject}\n   {mail.sender} · {mail.date[:16].replace('T', ' ')} · 번호 {mail.uid}"
            for order, mail in enumerate(page.mails, 1)
        ]
        return OrchestratorReply(
            agent_name=MAIL_AGENT, message=f"받은 메일 {page.total}통 중 {page.page}쪽입니다.\n\n" + "\n".join(lines),
        )

    def mail(self, mail: MailDetail) -> OrchestratorReply:
        attachments = f"\n\n첨부파일: {', '.join(mail.attachments)}" if mail.attachments else ""
        return OrchestratorReply(
            agent_name=MAIL_AGENT,
            message=f"'{mail.subject}' 메일입니다. (번호 {mail.uid})",
            detail=f"보낸 사람: {mail.sender}\n\n{mail.content.strip() or '(본문 없음)'}{attachments}",
        )

    def mail_summary(self, mail: MailDetail, summary: str) -> OrchestratorReply:
        return OrchestratorReply(agent_name=MAIL_AGENT, message=f"'{mail.subject}' 메일 요약입니다. (번호 {mail.uid})\n\n{summary}")

    def contacts(self, contacts: list[Contact]) -> OrchestratorReply:
        lines = [f"{contact.name or '(이름 없음)'} · {contact.team or '팀 없음'} · {contact.email or '이메일 없음'}" for contact in contacts]
        return OrchestratorReply(agent_name=MAIL_AGENT, message=f"주소록에 {len(contacts)}명이 있습니다.", detail="\n".join(lines) or None)

    def mail_draft(self, draft: MailDraft) -> OrchestratorReply:
        return OrchestratorReply(
            agent_name=MAIL_AGENT,
            message=f"메일 초안입니다. 아직 보내지 않았습니다.\n\n제목: {draft.subject}\n\n{draft.content}",
            detail=f"받는 사람: {draft.to}",
            mail_draft=draft,
        )

    def routine(self, routine: GameLabRoutine) -> OrchestratorReply:
        if not routine.content:
            return OrchestratorReply(agent_name=GAME_AGENT, message="저장된 루틴이 아직 없습니다.")
        return OrchestratorReply(agent_name=GAME_AGENT, message=f"지금 저장된 루틴입니다.\n\n{routine.content}")

    def routine_draft(self, draft: GameLabRoutineRequest) -> OrchestratorReply:
        return OrchestratorReply(
            agent_name=GAME_AGENT,
            message=f"새 루틴 초안입니다. 저장하면 기존 루틴을 덮어씁니다. 아직 저장하지 않았습니다.\n\n{draft.content}",
            routine_draft=draft,
        )
