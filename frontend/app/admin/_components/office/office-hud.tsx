"use client";

import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Activity, ArrowRight, ChartColumn, House, ListChecks, Mic, Orbit, Send, Settings, Sofa, UsersRound, X } from "lucide-react";

import { cn } from "cn";

import { Switch } from "@/components/ui/switch";
import { STATUS_LABEL, TASK_LABEL, overallProgress, type Agent, type LogEntry, type Task } from "./office-data";

export type MenuKey = "home" | "agents" | "tasks" | "analytics" | "settings";

export const MENU: { key: MenuKey; label: string; icon: LucideIcon }[] = [
  { key: "home", label: "Home", icon: House },
  { key: "agents", label: "Agents", icon: UsersRound },
  { key: "tasks", label: "Tasks", icon: ListChecks },
  { key: "analytics", label: "Analytics", icon: ChartColumn },
  { key: "settings", label: "Settings", icon: Settings },
];

// 반투명 유리 패널 + 네온 블루 테두리
export const glass =
  "rounded-xl border border-sky-300/50 bg-gradient-to-br from-sky-500/15 via-slate-900/70 to-slate-950/80 text-slate-100 shadow-[0_0_22px_rgba(56,189,248,0.22),inset_0_0_18px_rgba(125,211,252,0.08)] backdrop-blur-md";

// 화면에 처음 나타날 때 차례로 올라오는 효과 (동작 줄이기 설정이면 생략)
export const appear = "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 motion-safe:duration-700 motion-safe:fill-mode-both";

export function MockBadge() {
  return <span className="rounded border border-amber-300/60 px-1.5 py-px text-[9px] font-bold tracking-wider text-amber-200">MOCK</span>;
}

export function Panel({ title, badge, className, children, delay = 0 }: { title: string; badge?: ReactNode; className?: string; children: ReactNode; delay?: number }) {
  return (
    <section aria-label={title} className={cn(glass, appear, "flex flex-col gap-2.5 p-4", className)} style={{ animationDelay: `${delay}ms` }}>
      <h2 className="flex items-center justify-between gap-2 border-b border-sky-300/20 pb-2 text-[11px] font-bold tracking-[0.2em] text-sky-300">
        {title}
        {badge}
      </h2>
      {children}
    </section>
  );
}

// 처음 그려진 다음 프레임에 true: 진행률 막대가 0에서 차오르는 효과에 쓴다
export function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  return mounted;
}

function Bar({ value, color, mounted }: { value: number; color: string; mounted: boolean }) {
  return (
    <span className="block h-1.5 overflow-hidden rounded-full bg-slate-700/80">
      <span
        className="block h-full rounded-full transition-[width] duration-[1400ms] ease-out motion-reduce:transition-none"
        style={{ width: mounted ? `${value}%` : "0%", backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
      />
    </span>
  );
}

// 왼쪽 메뉴 한 칸의 모양 (사무실·라운지 공통)
export function menuItemClass(active: boolean) {
  return cn(
    "flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-cyan-300",
    active
      ? "border-sky-300/70 bg-sky-500/25 text-white shadow-[0_0_14px_rgba(56,189,248,0.45)]"
      : "border-transparent text-slate-300 hover:border-sky-300/30 hover:bg-sky-500/10 hover:text-white",
  );
}

export function SideMenu({ active, onChange }: { active: MenuKey; onChange: (key: MenuKey) => void }) {
  return (
    <nav aria-label="사무실 메뉴" className={cn(glass, appear, "flex flex-col gap-1 p-3")}>
      <p className="mb-2 flex items-center gap-2 px-1 text-lg font-semibold tracking-wide [text-shadow:0_0_12px_rgba(56,189,248,0.8)]">
        <Orbit className="size-5 text-sky-300" aria-hidden />
        Solaude
      </p>
      {MENU.map(({ key, label, icon: Icon }) => (
        <button
          key={key}
          type="button"
          aria-current={active === key ? "page" : undefined}
          onClick={() => onChange(key)}
          className={menuItemClass(active === key)}
        >
          <Icon className="size-4" aria-hidden />
          {label}
        </button>
      ))}
      {/* 라운지는 패널이 아니라 별도 화면(/lounge)으로 이동 */}
      <Link href="/lounge" className={menuItemClass(false)}>
        <Sofa className="size-4" aria-hidden />
        Lounge
      </Link>
      <p className="mt-2 flex items-center gap-2 border-t border-sky-300/20 px-1 pt-3 text-[11px] text-slate-400">
        <Activity className="size-3.5 text-sky-300" aria-hidden />
        Solaude Core v1.0
        <span className="ml-auto size-2 rounded-full bg-green-400 shadow-[0_0_8px_#4ade80] motion-safe:animate-pulse" aria-hidden />
      </p>
    </nav>
  );
}

export function SystemStatus({ agents }: { agents: Agent[] }) {
  const active = agents.filter((agent) => agent.status !== "idle").length;
  return (
    <Panel title="SYSTEM STATUS" badge={<MockBadge />} delay={100}>
      <p className="flex items-center gap-2 text-base font-bold tracking-wider text-green-400">
        <span className="size-2.5 rounded-full bg-green-400 shadow-[0_0_10px_#4ade80] motion-safe:animate-pulse" aria-hidden />
        ONLINE
      </p>
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 text-xs text-slate-300">
        <dt>Active Agents</dt>
        <dd className="text-right font-semibold text-white tabular-nums">
          {active} / {agents.length}
        </dd>
        <dt>Task Success Rate</dt>
        <dd className="text-right font-semibold text-white">99.2%</dd>
        <dt>Avg Response Time</dt>
        <dd className="text-right font-semibold text-white">1.3s</dd>
      </dl>
      <svg viewBox="0 0 220 42" preserveAspectRatio="none" className="h-9 w-full" aria-hidden>
        <path d="M0 32 L18 29 L30 34 L46 20 L60 26 L76 16 L92 23 L108 9 L124 19 L141 13 L157 24 L173 7 L190 14 L205 4 L220 8 V42 H0 Z" fill="rgba(56,189,248,0.18)" />
        <path d="M0 32 L18 29 L30 34 L46 20 L60 26 L76 16 L92 23 L108 9 L124 19 L141 13 L157 24 L173 7 L190 14 L205 4 L220 8" fill="none" stroke="#38bdf8" strokeWidth="2" />
      </svg>
    </Panel>
  );
}

export function OverallProgress({ agents }: { agents: Agent[] }) {
  const mounted = useMounted();
  const overall = overallProgress(agents);
  const circumference = 2 * Math.PI * 40;
  return (
    <Panel title="OVERALL PROGRESS" badge={<MockBadge />} delay={150}>
      <div className="flex items-center gap-4">
        <svg viewBox="0 0 100 100" className="size-28 shrink-0" role="img" aria-label={`전체 진행률 ${overall}%`}>
          <defs>
            <linearGradient id="hud-ring" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#22d3ee" />
              <stop offset="0.5" stopColor="#4ade80" />
              <stop offset="1" stopColor="#a78bfa" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="40" fill="none" strokeWidth="10" className="stroke-slate-700/80" />
          <circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            strokeWidth="10"
            strokeLinecap="round"
            stroke="url(#hud-ring)"
            strokeDasharray={circumference}
            strokeDashoffset={mounted ? circumference * (1 - overall / 100) : circumference}
            transform="rotate(-90 50 50)"
            className="transition-[stroke-dashoffset] duration-[1600ms] ease-out motion-reduce:transition-none"
          />
          <text x="50" y="47" textAnchor="middle" dominantBaseline="central" className="fill-white text-[22px] font-bold">
            {overall}%
          </text>
          <text x="50" y="65" textAnchor="middle" className="fill-slate-400 text-[8px] tracking-widest">
            COMPLETE
          </text>
        </svg>
        <ul className="flex flex-1 flex-col gap-1.5 text-xs">
          {agents.map((agent) => (
            <li key={agent.id} className="flex flex-col gap-0.5">
              <span className="flex items-center gap-2">
                <span className="size-2 rounded-full" style={{ backgroundColor: agent.color }} aria-hidden />
                <span className="flex-1 truncate text-slate-300">{agent.name.replace(" Agent", "")}</span>
                <span className="font-semibold tabular-nums">{agent.progress}%</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

export function AgentsView({ agents, onSelect }: { agents: Agent[]; onSelect: (agent: Agent) => void }) {
  const mounted = useMounted();
  return (
    <Panel title="AGENTS" badge={<MockBadge />}>
      <ul className="flex flex-col gap-1.5">
        {agents.map((agent) => {
          const Icon = agent.icon;
          return (
            <li key={agent.id}>
              <button
                type="button"
                onClick={() => onSelect(agent)}
                className="flex w-full items-center gap-2.5 rounded-lg border border-transparent px-2 py-1.5 text-left hover:border-sky-300/40 hover:bg-sky-500/10 focus-visible:outline-2 focus-visible:outline-cyan-300"
              >
                <Icon className="size-4 shrink-0" style={{ color: agent.color }} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold">{agent.name}</span>
                  <Bar value={agent.progress} color={agent.color} mounted={mounted} />
                </span>
                <span className="text-[10px] text-slate-400">{STATUS_LABEL[agent.status]}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

const TASK_COLOR = { done: "text-green-300", running: "text-sky-300", queued: "text-amber-200" } as const;

export function TasksView({ tasks, agents }: { tasks: Task[]; agents: Agent[] }) {
  const mounted = useMounted();
  return (
    <Panel title="TASKS" badge={<MockBadge />}>
      <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto pr-1">
        {tasks.map((task) => {
          const agent = agents.find((item) => item.id === task.agentId);
          return (
            <li key={task.id} className="flex flex-col gap-1 rounded-lg border border-sky-300/15 bg-slate-950/40 p-2">
              <span className="flex items-center gap-2 text-xs">
                <span className="flex-1 truncate font-semibold">{task.title}</span>
                <span className={cn("text-[10px] font-bold", TASK_COLOR[task.status])}>{TASK_LABEL[task.status]}</span>
              </span>
              <span className="text-[10px] text-slate-400">{agent?.name}</span>
              <Bar value={task.progress} color={agent?.color ?? "#38bdf8"} mounted={mounted} />
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

export function AnalyticsView({ tasks, agents }: { tasks: Task[]; agents: Agent[] }) {
  const done = tasks.filter((task) => task.status === "done").length;
  const running = tasks.filter((task) => task.status === "running").length;
  return (
    <Panel title="ANALYTICS" badge={<MockBadge />}>
      <dl className="grid grid-cols-3 gap-2 text-center">
        {[
          ["완료", done],
          ["진행 중", running],
          ["대기", tasks.length - done - running],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-sky-300/20 bg-slate-950/40 py-2">
            <dt className="text-[10px] text-slate-400">{label}</dt>
            <dd className="text-xl font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex h-24 items-end gap-2" role="img" aria-label="에이전트별 진행률 막대그래프">
        {agents.map((agent) => (
          <span key={agent.id} className="flex flex-1 flex-col items-center gap-1">
            <span className="w-full rounded-t" style={{ height: `${agent.progress * 0.8}px`, backgroundColor: agent.color, boxShadow: `0 0 8px ${agent.color}` }} />
            <span className="text-[9px] text-slate-400">{agent.name.slice(0, 4)}</span>
          </span>
        ))}
      </div>
    </Panel>
  );
}

export function SettingsView({ animate, onAnimate }: { animate: boolean; onAnimate: (on: boolean) => void }) {
  return (
    <Panel title="SETTINGS">
      {[{ id: "office-animate", label: "3D 애니메이션", hint: "지구본·궤도·모니터 움직임", checked: animate, onChange: onAnimate }].map((item) => (
        <label key={item.id} htmlFor={item.id} className="flex items-center gap-3 rounded-lg border border-sky-300/15 bg-slate-950/40 p-2.5">
          <span className="flex-1">
            <span className="block text-sm font-semibold">{item.label}</span>
            <span className="block text-[11px] text-slate-400">{item.hint}</span>
          </span>
          <Switch id={item.id} checked={item.checked} onCheckedChange={item.onChange} />
        </label>
      ))}
      <p className="text-[11px] text-slate-400">마우스 휠로 확대·축소합니다.</p>
    </Panel>
  );
}

export function AgentDetail({ agent, tasks, onClose }: { agent: Agent; tasks: Task[]; onClose: () => void }) {
  const mounted = useMounted();
  const Icon = agent.icon;
  const mine = tasks.filter((task) => task.agentId === agent.id);
  return (
    <section aria-label={`${agent.name} 상세 정보`} className={cn(glass, "flex flex-col gap-3 p-4 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-right-4 motion-safe:duration-300")}>
      <header className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-lg border bg-sky-500/15" style={{ borderColor: agent.color, color: agent.color }}>
          <Icon className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg leading-tight font-semibold">{agent.name}</h2>
          <p className="text-xs text-slate-400">{agent.role}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="상세 정보 닫기" className="rounded-md p-1 text-slate-300 hover:bg-sky-500/15 hover:text-white">
          <X className="size-4" />
        </button>
      </header>
      <p className="text-sm text-slate-300">{agent.description}</p>
      <dl className="grid grid-cols-[5rem_1fr] gap-y-1 text-xs">
        <dt className="text-slate-400">상태</dt>
        <dd className="font-semibold">{STATUS_LABEL[agent.status]}</dd>
        <dt className="text-slate-400">현재 작업</dt>
        <dd>{agent.task}</dd>
      </dl>
      <div className="flex flex-col gap-1">
        <span className="flex justify-between text-xs">
          <span className="text-slate-400">진행률</span>
          <span className="font-semibold tabular-nums">{agent.progress}%</span>
        </span>
        <Bar value={agent.progress} color={agent.color} mounted={mounted} />
      </div>
      <div className="flex flex-col gap-1.5">
        <h3 className="flex items-center gap-2 text-xs font-bold tracking-wider text-sky-300">
          맡은 작업 <MockBadge />
        </h3>
        {mine.length === 0 && <p className="text-xs text-slate-400">맡은 작업이 없습니다.</p>}
        {mine.map((task) => (
          <p key={task.id} className="flex items-center gap-2 text-xs">
            <ArrowRight className="size-3 text-sky-300" aria-hidden />
            <span className="flex-1">{task.title}</span>
            <span className={cn("font-bold", TASK_COLOR[task.status])}>{TASK_LABEL[task.status]}</span>
          </p>
        ))}
      </div>
    </section>
  );
}

export function ActivityLog({ logs }: { logs: LogEntry[] }) {
  return (
    <Panel title="LIVE ACTIVITY LOG" badge={<MockBadge />} delay={200}>
      <ul aria-live="polite" className="flex flex-col gap-1.5 text-xs">
        {logs.map((log) => (
          <li key={log.id} className="grid grid-cols-[auto_auto_6.5rem_1fr] items-center gap-2 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-left-2">
            <span className="size-2 rounded-full" style={{ backgroundColor: log.color, boxShadow: `0 0 6px ${log.color}` }} aria-hidden />
            <span className="text-sky-300 tabular-nums">{log.time}</span>
            <span className="truncate font-semibold">{log.agent}</span>
            <span className="truncate text-slate-300">{log.message}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function CommandBar({ listening, onToggleMic, onCommand }: { listening: boolean; onToggleMic: () => void; onCommand: (text: string) => void }) {
  const [text, setText] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = text.trim();
    if (!value) return;
    onCommand(value);
    setText("");
  }
  return (
    <form onSubmit={submit} aria-label="AI 명령 입력" className={cn(glass, appear, "flex items-center gap-3 p-3")} style={{ animationDelay: "250ms" }}>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex h-5 items-center gap-[3px]" aria-hidden>
          {Array.from({ length: 22 }, (_, index) => (
            <span
              key={index}
              className="w-[3px] rounded-full bg-sky-300 shadow-[0_0_6px_#38bdf8] motion-safe:animate-pulse"
              style={{
                height: `${[30, 60, 90, 45, 75, 100, 55, 80, 40, 65][index % 10]}%`,
                animationDuration: listening ? "0.5s" : "1.6s",
                animationDelay: `${(index % 7) * 0.12}s`,
                opacity: listening ? 1 : 0.6,
              }}
            />
          ))}
        </div>
        <label htmlFor="office-command" className="sr-only">
          Solaude에게 명령하기
        </label>
        <input
          id="office-command"
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={300}
          placeholder={listening ? "듣는 중... (음성 인식 미연결 · MOCK)" : "How can I help you today?"}
          className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-400"
        />
      </div>
      <button type="submit" aria-label="명령 보내기" className="rounded-lg p-2 text-sky-300 hover:bg-sky-500/15 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300">
        <Send className="size-4" />
      </button>
      <button
        type="button"
        onClick={onToggleMic}
        aria-pressed={listening}
        aria-label={listening ? "마이크 끄기" : "마이크 켜기 (MOCK)"}
        className={cn(
          "flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-sky-300 text-sky-200 transition-shadow focus-visible:outline-2 focus-visible:outline-cyan-300",
          listening ? "bg-cyan-500/30 shadow-[0_0_26px_#22d3ee]" : "bg-sky-500/10 shadow-[0_0_14px_rgba(56,189,248,0.6)]",
        )}
      >
        <Mic className="size-5" />
      </button>
    </form>
  );
}
