"use client";

import { useEffect, useRef, useState } from "react";
import type { SubmitEvent } from "react";
import { LogOut, Send, Users } from "lucide-react";

import { Panel } from "@/app/lounge/_components/hud";
import { Button } from "@/components/ui/button";
import type { WorkspaceState } from "./workspace-data";

function timeOf(iso: string) {
  return new Date(iso).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false });
}

// 회의실: 참가하면 내 아바타가 회의실로 걸어가고, 참가한 사람끼리 대화한다
export function MeetingPanel({
  state,
  onMeeting,
  onMessage,
}: {
  state: WorkspaceState;
  onMeeting: (joined: boolean) => Promise<boolean>;
  onMessage: (content: string) => Promise<boolean>;
}) {
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const joined = state.members.some((member) => member.is_me && member.in_meeting);
  const attendees = state.members.filter((member) => member.in_meeting).map((member) => member.name);
  const lastId = state.messages.at(-1)?.id;

  // 새 대화가 오면 맨 아래로 내린다
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [lastId, joined]);

  async function toggle() {
    setPending(true);
    await onMeeting(!joined);
    setPending(false);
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
    <Panel title="MEETING" delay={200} badge={<span className="tracking-normal text-slate-300">{attendees.length}명 참가</span>}>
      <p className="text-xs text-slate-300">{attendees.length ? attendees.join(", ") : "지금은 회의가 없습니다."}</p>
      {joined && (
        <>
          <ul ref={list} aria-label="회의 대화" aria-live="polite" className="flex h-44 flex-col gap-2 overflow-y-auto rounded-lg border border-sky-300/20 bg-slate-950/50 p-2 text-xs scheme-dark">
            {state.messages.length === 0 && <li className="m-auto text-slate-400">첫 메시지를 보내 보세요.</li>}
            {state.messages.map((message) => (
              <li key={message.id} className={message.is_me ? "max-w-[85%] self-end text-right" : "max-w-[85%] self-start"}>
                <span className="text-[10px] text-slate-400">
                  {message.name} {timeOf(message.created_at)}
                </span>
                <p className={`rounded-lg px-2 py-1 text-left break-words whitespace-pre-wrap ${message.is_me ? "bg-sky-600/60" : "bg-slate-700/70"}`}>{message.content}</p>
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
              className="min-w-0 flex-1 rounded-lg border border-sky-300/30 bg-slate-950/60 px-2.5 py-1.5 text-xs text-white outline-none placeholder:text-slate-400 focus-visible:border-cyan-300"
            />
            <button type="submit" disabled={pending} aria-label="보내기" className="rounded-lg p-1.5 text-sky-300 hover:bg-sky-500/15 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300 disabled:opacity-50">
              <Send className="size-4" />
            </button>
          </form>
        </>
      )}
      <Button variant="secondary" size="sm" onClick={toggle} disabled={pending}>
        {joined ? <LogOut aria-hidden /> : <Users aria-hidden />}
        {joined ? "회의 나가기" : "회의 참가"}
      </Button>
    </Panel>
  );
}
