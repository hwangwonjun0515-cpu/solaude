import type { LucideIcon } from "lucide-react";
import { CalendarCheck, ChartColumn, CodeXml, Mail, ScrollText, ShieldCheck } from "lucide-react";

// 멀티 에이전트 사무실의 데이터 계약.
// 지금은 백엔드가 없어서 아래 MOCK 값을 쓴다. 나중에 FastAPI의 에이전트 API가 생기면
// 같은 모양(타입)으로 응답을 받아 MOCK_* 대신 넣으면 된다.

export type AgentStatus = "working" | "idle" | "online";
export type ScreenKind = "radar" | "code" | "plan" | "chart" | "mail" | "shield";

export type Agent = {
  id: string;
  name: string;
  role: string;
  task: string;
  status: AgentStatus;
  progress: number;
  color: string;
  icon: LucideIcon;
  screen: ScreenKind;
  href?: string; // 있으면 클릭했을 때 상세 패널 대신 그 페이지로 이동
  description: string;
};

export type TaskStatus = "done" | "running" | "queued";

export type Task = {
  id: number;
  title: string;
  agentId: string;
  status: TaskStatus;
  progress: number;
};

export type LogEntry = {
  id: number;
  time: string;
  agent: string;
  message: string;
  color: string;
};

export const MOCK_AGENTS: Agent[] = [
  {
    id: "saju",
    name: "saju",
    role: "사주 관리",
    task: "사주 페이지 관리 · 클릭해서 이동",
    status: "working",
    progress: 100,
    color: "#a78bfa",
    icon: ScrollText,
    screen: "radar",
    href: "/admin/saju",
    description: "사주풀이 페이지를 관리합니다.",
  },
  {
    id: "coding",
    name: "Coding Agent",
    role: "코드 작성",
    task: "Building solutions",
    status: "working",
    progress: 92,
    color: "#fb923c",
    icon: CodeXml,
    screen: "code",
    description: "기능을 구현하고 테스트를 돌립니다.",
  },
  {
    id: "planning",
    name: "Planning Agent",
    role: "일정 계획",
    task: "Organizing tasks",
    status: "idle",
    progress: 85,
    color: "#fde047",
    icon: CalendarCheck,
    screen: "plan",
    description: "작업을 나누고 일정을 짭니다.",
  },
  {
    id: "analysis",
    name: "Analysis Agent",
    role: "데이터 분석",
    task: "Analyzing data",
    status: "working",
    progress: 78,
    color: "#4ade80",
    icon: ChartColumn,
    screen: "chart",
    description: "데이터를 분석해 보고서를 만듭니다.",
  },
  {
    id: "mail",
    name: "메일 관리자",
    role: "Communication Agent",
    task: "메일함 관리 · 클릭해서 이동",
    status: "online",
    progress: 90,
    color: "#22d3ee",
    icon: Mail,
    screen: "mail",
    href: "/admin/mail",
    description: "받은편지함을 확인하고 메일을 보냅니다. (실제 Gmail 연결)",
  },
  {
    id: "security",
    name: "Security Agent",
    role: "보안 감시",
    task: "Monitoring system",
    status: "online",
    progress: 100,
    color: "#38bdf8",
    icon: ShieldCheck,
    screen: "shield",
    description: "로그인과 시스템 상태를 지켜봅니다.",
  },
];

export const MOCK_TASKS: Task[] = [
  { id: 1, title: "사주풀이 페이지 점검", agentId: "saju", status: "done", progress: 100 },
  { id: 2, title: "관리자 화면 기능 구현", agentId: "coding", status: "running", progress: 64 },
  { id: 3, title: "다음 주 일정 정리 (3건)", agentId: "planning", status: "running", progress: 40 },
  { id: 4, title: "CCTV 배분 결과 분석", agentId: "analysis", status: "done", progress: 100 },
  { id: 5, title: "문의 메일 답장 초안", agentId: "mail", status: "queued", progress: 0 },
  { id: 6, title: "로그인 시도 점검", agentId: "security", status: "running", progress: 82 },
];

export const MOCK_LOGS: LogEntry[] = [
  { id: 4, time: "17:24", agent: "Planning Agent", message: "Schedule updated (3 tasks)", color: "#fde047" },
  { id: 3, time: "17:24", agent: "Coding Agent", message: "Code generation complete", color: "#fb923c" },
  { id: 2, time: "17:23", agent: "Analysis Agent", message: "Analysis report ready", color: "#4ade80" },
  { id: 1, time: "17:23", agent: "메일 관리자", message: "Draft report created", color: "#f472b6" },
];

// 실시간 로그 흉내용 문장 (MOCK)
export const MOCK_EVENTS: { agentId: string; message: string }[] = [
  { agentId: "security", message: "Login check passed" },
  { agentId: "saju", message: "Saju page checked" },
  { agentId: "coding", message: "Build finished without errors" },
  { agentId: "analysis", message: "Chart data refreshed" },
  { agentId: "planning", message: "Task priority re-ordered" },
  { agentId: "mail", message: "Inbox synced" },
];

export const STATUS_LABEL: Record<AgentStatus, string> = { working: "WORKING", idle: "IDLE", online: "ONLINE" };
export const TASK_LABEL: Record<TaskStatus, string> = { done: "완료", running: "진행 중", queued: "대기" };

export function overallProgress(agents: Agent[]) {
  return Math.round(agents.reduce((sum, agent) => sum + agent.progress, 0) / agents.length);
}
