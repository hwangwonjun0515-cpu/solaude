"use client";

import { useEffect, useRef, useState } from "react";
import type { SubmitEvent } from "react";
import { LogOut, Send, Users, X } from "lucide-react";

import { Panel } from "@/app/lounge/_components/hud";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { displayName, type WorkspaceAgent, type WorkspaceState } from "./workspace-data";

function timeOf(iso: string) {
  return new Date(iso).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false });
}

// 회의실: 라운지 에이전트 중 한 명을 고르거나 내 이름으로 참가한다. 참가하면 내 아바타가 회의실로 걸어가고, 참가한 사람끼리 대화한다
export function MeetingPanel({
  state,
  onMeeting,
  onMessage,
}: {
  state: WorkspaceState;
  onMeeting: (joined: boolean, agentName: string | null) => Promise<boolean>;
  onMessage: (content: string) => Promise<boolean>;
}) {
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [agents, setAgents] = useState<WorkspaceAgent[] | null>(null); // 있으면 에이전트 고르는 중
  const [agentError, setAgentError] = useState("");
  const list = useRef<HTMLUListElement>(null);
  const joined = state.members.some((member) => member.is_me && member.in_meeting);
  const attendees = state.members.filter((member) => member.in_meeting).map(displayName);
  const lastId = state.messages.at(-1)?.id;

  // 새 대화가 오면 맨 아래로 내린다
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [lastId, joined]);

  async function changeMeeting(join: boolean, agentName: string | null) {
    setPending(true);
    if (await onMeeting(join, agentName)) setAgents(null);
    setPending(false);
  }

  async function openAgents() {
    setPending(true);
    setAgentError("");
    try {
      setAgents(await api<WorkspaceAgent[]>("/workspace/agents"));
    } catch (reason) {
      setAgentError(reason instanceof Error ? reason.message : "에이전트를 불러오지 못했습니다.");
    }
    setPending(false);
  }

  function toggle() {
    if (joined) void changeMeeting(false, null);
    else void openAgents();
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = text.trim();
    if (!content || pending) return;
    setPending(true);
    if (await onMessage(content)) setText("");
    setPending(false);
  }

  return (
    <Panel title="MEETING" delay={200} className={joined ? "lg:w-[26rem]" : "lg:w-72"} badge={<span className="tracking-normal text-slate-300">{attendees.length}명 참가</span>}>
      <p className="text-sm text-slate-300">{attendees.length ? attendees.join(", ") : "지금은 회의가 없습니다."}</p>
      {joined && (
        <>
          <ul ref={list} aria-label="회의 대화" aria-live="polite" className="flex h-80 flex-col gap-3 overflow-y-auto rounded-lg border border-sky-300/20 bg-slate-950/50 p-3 text-base scheme-dark lg:h-[clamp(11.5rem,calc(82vh-31rem),20rem)]">
            {state.messages.length === 0 && <li className="m-auto text-slate-400">첫 메시지를 보내 보세요.</li>}
            {state.messages.map((message) => (
              <li key={message.id} className={message.is_me ? "max-w-[85%] self-end text-right" : "max-w-[85%] self-start"}>
                <span className="text-xs text-slate-400">
                  {displayName(message)} {timeOf(message.created_at)}
                </span>
                <p className={`rounded-lg px-3 py-1.5 text-left break-words whitespace-pre-wrap ${message.is_me ? "bg-sky-600/60" : "bg-slate-700/70"}`}>{message.content}</p>
              </li>
            ))}
          </ul>
          <form onSubmit={submit} className="flex items-center gap-2">
            <input
              value={text}
              onChange={(event) => setText(event.target.value)}
              maxLength={500}
              aria-label="회의 메시지"
              placeholder="메시지 입력"
              className="min-w-0 flex-1 rounded-lg border border-sky-300/30 bg-slate-950/60 px-3 py-2 text-base text-white outline-none placeholder:text-slate-400 focus-visible:border-cyan-300"
            />
            <button type="submit" disabled={pending} aria-label="보내기" className="rounded-lg p-1.5 text-sky-300 hover:bg-sky-500/15 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300 disabled:opacity-50">
              <Send className="size-5" />
            </button>
          </form>
        </>
      )}
      {agentError && (
        <p role="alert" className="text-xs text-amber-200">
          {agentError}
        </p>
      )}
      {!joined && agents ? (
        <>
          <p className="text-xs font-semibold text-sky-200">누구로 참가할까요?</p>
          <ul aria-label="참가할 에이전트" className="grid max-h-56 grid-cols-2 gap-1.5 overflow-y-auto scheme-dark">
            {agents.map((agent) => (
              <li key={`${agent.name} ${agent.role}`}>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => void changeMeeting(true, agent.name)}
                  className="w-full rounded-lg border border-sky-300/30 px-2 py-1.5 text-left text-xs hover:border-cyan-200 hover:bg-sky-500/20 focus-visible:outline-2 focus-visible:outline-cyan-300 disabled:opacity-50"
                >
                  <span className="block truncate font-semibold">{agent.name}</span>
                  <span className="block truncate text-[10px] text-slate-400">{agent.role}</span>
                </button>
              </li>
            ))}
          </ul>
          <Button variant="secondary" size="sm" onClick={() => void changeMeeting(true, null)} disabled={pending}>
            <Users aria-hidden />내 이름으로 참가
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setAgents(null)} disabled={pending}>
            <X aria-hidden />
            취소
          </Button>
        </>
      ) : (
        <Button variant="secondary" size="sm" onClick={toggle} disabled={pending}>
          {joined ? <LogOut aria-hidden /> : <Users aria-hidden />}
          {joined ? "회의 나가기" : "회의 참가"}
        </Button>
      )}
    </Panel>
  );
}
