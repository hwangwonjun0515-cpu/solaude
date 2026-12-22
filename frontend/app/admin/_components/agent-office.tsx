"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";

import { cn } from "cn";

import { useAuthStore } from "@/stores/auth-store";

import { MOCK_AGENTS, MOCK_EVENTS, MOCK_LOGS, MOCK_TASKS, type Agent, type LogEntry } from "./office/office-data";
import {
  ActivityLog,
  AgentDetail,
  AgentsView,
  AnalyticsView,
  CommandBar,
  OverallProgress,
  SettingsView,
  SideMenu,
  SystemStatus,
  TasksView,
  appear,
  type MenuKey,
} from "./office/office-hud";

// 3D 장면은 브라우저에서만 그린다 (WebGL은 서버에서 만들 수 없음)
const OfficeScene = dynamic(() => import("./office/office-scene"), {
  ssr: false,
  loading: () => (
    <div className="flex size-full items-center justify-center text-sm text-sky-300/80 motion-safe:animate-pulse">3D 관제실을 불러오는 중...</div>
  ),
});

const MAIL_AGENT_ID = "mail";

function now() {
  return new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false });
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// 멀티 에이전트 관제실: 3D 공간(Three.js) 위에 HUD 패널을 겹쳐 놓는다.
// 에이전트·작업·로그는 아직 백엔드가 없어 MOCK 데이터이고, 화면에 MOCK 표시를 붙였다.
export function AgentOffice() {
  const router = useRouter();
  const [menu, setMenu] = useState<MenuKey>("home");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // 메일 관리자는 주인 계정에게만 보인다 (메일 API도 서버에서 주인만 허용). 작업·로그에서도 함께 뺀다
  const isOwner = useAuthStore((state) => state.isOwner);
  const agents = useMemo(() => (isOwner ? MOCK_AGENTS : MOCK_AGENTS.filter((agent) => agent.id !== MAIL_AGENT_ID)), [isOwner]);
  const tasks = useMemo(() => MOCK_TASKS.filter((task) => agents.some((agent) => agent.id === task.agentId)), [agents]);
  const [logs, setLogs] = useState<LogEntry[]>(() => MOCK_LOGS.filter((log) => agents.some((agent) => agent.name === log.agent)));
  const [listening, setListening] = useState(false);
  const [animate, setAnimate] = useState(() => !prefersReducedMotion());
  const nextId = useRef(MOCK_LOGS.length + 1);
  const selected = agents.find((agent) => agent.id === selectedId) ?? null;

  function addLog(agent: string, message: string, color: string) {
    const id = nextId.current++;
    setLogs((items) => [{ id, time: now(), agent, message, color }, ...items].slice(0, 5));
  }

  // 실시간 활동 로그 흉내 (MOCK): 8초마다 에이전트 한 명이 한 일을 기록
  useEffect(() => {
    if (!animate) return;
    let step = 0;
    const timer = window.setInterval(() => {
      const event = MOCK_EVENTS[step++ % MOCK_EVENTS.length];
      const agent = agents.find((item) => item.id === event.agentId);
      if (!agent) return;
      const id = nextId.current++;
      setLogs((items) => [{ id, time: now(), agent: agent.name, message: event.message, color: agent.color }, ...items].slice(0, 5));
    }, 8000);
    return () => window.clearInterval(timer);
  }, [animate, agents]);

  function selectAgent(agent: Agent) {
    if (agent.href) {
      router.push(agent.href);
      return;
    }
    setSelectedId(agent.id);
  }

  function command(text: string) {
    addLog("You", text, "#e2e8f0");
    // 실제 AI 오케스트레이터가 연결되면 여기서 FastAPI로 보낸다
    addLog("Solaude", "MOCK: AI가 아직 연결되지 않아 명령을 기록만 했습니다.", "#38bdf8");
  }

  const leftPanel =
    menu === "agents" ? (
      <AgentsView agents={agents} onSelect={selectAgent} />
    ) : menu === "tasks" ? (
      <TasksView tasks={tasks} agents={agents} />
    ) : menu === "analytics" ? (
      <AnalyticsView tasks={tasks} agents={agents} />
    ) : menu === "settings" ? (
      <SettingsView animate={animate} onAnimate={setAnimate} />
    ) : (
      <SystemStatus agents={agents} />
    );

  // 넓은 화면: 3D 위에 HUD를 절대 위치로 겹친다 / 좁은 화면: 3D 아래에 패널을 차례로 쌓는다
  const hud = "lg:pointer-events-auto lg:absolute";

  return (
    <div className="relative flex flex-1 flex-col gap-3 overflow-hidden rounded-2xl bg-[#020617] lg:block lg:h-[min(82vh,820px)] lg:min-h-[680px]">
      <div className="relative h-[460px] w-full lg:absolute lg:inset-0 lg:h-full">
        <OfficeScene agents={agents} selectedId={selectedId} animate={animate} onSelect={selectAgent} />
        {/* 가장자리를 어둡게 해서 HUD 글자가 잘 보이게 */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(2,6,23,0.75),transparent_24%,transparent_76%,rgba(2,6,23,0.6)),linear-gradient(0deg,rgba(2,6,23,0.7),transparent_28%,transparent_85%,rgba(2,6,23,0.55))]"
        />
      </div>

      <header className={cn(appear, "pointer-events-none order-first px-4 pt-4 text-center lg:absolute lg:top-5 lg:left-1/2 lg:w-80 lg:-translate-x-1/2 lg:p-0")}>
        <p className="text-[10px] font-bold tracking-[0.35em] text-sky-300">CENTRAL INTELLIGENCE</p>
        <h1 className="text-4xl font-bold tracking-wide text-sky-100 [text-shadow:0_0_22px_rgba(56,189,248,0.95)]">Solaude</h1>
        <p className="mt-1 text-sm font-medium text-slate-100 [text-shadow:0_0_10px_rgba(56,189,248,0.8)]">Multi-Agent Intelligence System</p>
        <p className="mt-0.5 text-xs tracking-wider text-slate-300">Think · Plan · Act · Together</p>
      </header>

      <div className="grid gap-3 px-3 pb-3 sm:grid-cols-2 lg:pointer-events-none lg:absolute lg:inset-0 lg:block lg:p-0">
        <div className={cn(hud, "lg:top-4 lg:left-4 lg:w-44")}>
          <SideMenu active={menu} onChange={setMenu} />
        </div>
        <div className={cn(hud, "lg:top-4 lg:left-52 lg:w-64")} key={menu}>
          {leftPanel}
        </div>
        <div className={cn(hud, "lg:top-4 lg:right-4 lg:w-80")}>
          {selected ? <AgentDetail agent={selected} tasks={tasks} onClose={() => setSelectedId(null)} /> : <OverallProgress agents={agents} />}
        </div>
        <div className={cn(hud, "lg:bottom-4 lg:left-4 lg:w-[22rem]")}>
          <ActivityLog logs={logs} />
        </div>
        <p
          className={cn(
            appear,
            "hidden text-center text-[11px] font-semibold tracking-[0.25em] whitespace-nowrap text-sky-200 [text-shadow:0_0_12px_#0ea5e9] lg:absolute lg:bottom-7 lg:left-1/2 lg:block lg:-translate-x-1/2",
          )}
        >
          — SOLAUDE IS WORKING FOR YOU. —
        </p>
        <div className={cn(hud, "lg:right-4 lg:bottom-4 lg:w-[22rem]")}>
          <CommandBar listening={listening} onToggleMic={() => setListening((on) => !on)} onCommand={command} />
        </div>
      </div>
    </div>
  );
}
