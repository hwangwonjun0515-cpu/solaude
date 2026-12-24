"use client";

import { useEffect, useRef, useState } from "react";
import type { SubmitEvent } from "react";
import { Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { Panel } from "./hud";

// POST /orchestrator/messages 응답 (backend orchestrator_output_port.py의 OrchestratorReply와 같은 모양)
type OrchestratorReply = {
  agent_name: string | null;
  message: string;
  detail: string | null;
  mail_draft: { to: string; subject: string; content: string } | null;
  routine_draft: { content: string } | null;
};

type ChatMessage = { id: number; role: "user" | "assistant" } & OrchestratorReply;

const PLAIN = { agent_name: null, detail: null, mail_draft: null, routine_draft: null };
const HISTORY_LENGTH = 10;

// OWNER 캐릭터를 눌렀을 때 나오는 대화창: 일을 말하면 알맞은 에이전트가 처리한 결과를 보여 준다
// 메일 발송·루틴 저장은 확인 버튼을 눌러야 기존 API로 실행된다
export function OrchestratorChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [messages, pending]);

  function add(role: ChatMessage["role"], reply: OrchestratorReply) {
    setMessages((before) => [...before, { ...reply, id: before.length, role }]);
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = text.trim();
    if (!message || pending) return;
    // detail(메일 본문·주소)은 보내지 않는다
    const history = messages.slice(-HISTORY_LENGTH).map((past) => ({ role: past.role, text: past.message }));
    add("user", { ...PLAIN, message });
    setText("");
    setPending(true);
    try {
      add("assistant", await api<OrchestratorReply>("/orchestrator/messages", { message, history }));
    } catch (reason) {
      add("assistant", { ...PLAIN, message: reason instanceof Error ? reason.message : "요청을 처리하지 못했습니다." });
    } finally {
      setPending(false);
    }
  }

  function closeDraft(id: number) {
    setMessages((before) => before.map((message) => (message.id === id ? { ...message, mail_draft: null, routine_draft: null } : message)));
  }

  async function confirm({ id, agent_name, mail_draft, routine_draft }: ChatMessage) {
    if (pending) return;
    setPending(true);
    try {
      if (mail_draft) await api("/admin/mail/send", mail_draft);
      else if (routine_draft) await api("/game-lab/routine", routine_draft);
      closeDraft(id);
      add("assistant", { ...PLAIN, agent_name, message: mail_draft ? "메일을 보냈습니다." : "루틴을 저장했습니다." });
    } catch (reason) {
      add("assistant", { ...PLAIN, agent_name, message: reason instanceof Error ? reason.message : "실행하지 못했습니다." });
    } finally {
      setPending(false);
    }
  }

  function cancel(message: ChatMessage) {
    closeDraft(message.id);
    add("assistant", { ...PLAIN, agent_name: message.agent_name, message: "취소했습니다. 실행하지 않았습니다." });
  }

  return (
    <Panel title="ORCHESTRATOR" className="lg:w-72">
      <div role="log" aria-label="오케스트레이터 대화" className="flex max-h-72 flex-col gap-2 overflow-y-auto text-sm">
        {messages.length === 0 && <p className="text-xs text-slate-300">시킬 일을 말해 주세요. 예: 받은 메일 보여 줘</p>}
        {messages.map((message) => (
          <div key={message.id} className={message.role === "user" ? "ml-6 rounded-lg bg-sky-500/25 p-2" : "mr-2 rounded-lg bg-slate-800/70 p-2"}>
            {message.role === "assistant" && <p className="mb-1 text-xs font-semibold text-sky-300">{message.agent_name ? `처리: ${message.agent_name}` : "오케스트레이터"}</p>}
            <p className="break-words whitespace-pre-wrap">{message.message}</p>
            {message.detail && <p className="mt-2 border-t border-sky-300/20 pt-2 text-xs break-words whitespace-pre-wrap text-slate-300">{message.detail}</p>}
            {(message.mail_draft || message.routine_draft) && (
              <div className="mt-2 flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => void confirm(message)} disabled={pending}>
                  {message.mail_draft ? "보내기" : "저장하기"}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => cancel(message)} disabled={pending}>
                  취소
                </Button>
              </div>
            )}
          </div>
        ))}
        {pending && (
          <p role="status" className="text-xs text-slate-300">
            처리하는 중...
          </p>
        )}
        <div ref={bottom} />
      </div>
      <form onSubmit={submit} className="flex gap-2">
        <Input value={text} onChange={(event) => setText(event.target.value)} aria-label="시킬 일" placeholder="시킬 일을 입력하세요" maxLength={2000} />
        <Button type="submit" size="icon" variant="secondary" aria-label="보내기" disabled={pending || !text.trim()}>
          <Send aria-hidden />
        </Button>
      </form>
    </Panel>
  );
}
