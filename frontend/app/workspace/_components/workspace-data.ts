import { AVATAR_COLORS, type Avatar } from "@/app/lounge/_components/lounge-data";

// GET /workspace/state 응답 (backend workspace_dto.py의 WorkspaceState와 같은 모양)
export type WorkspaceMember = Avatar & {
  team: string;
  is_leader: boolean;
  is_me: boolean;
  is_online: boolean;
  in_meeting: boolean;
  agent_name: string | null; // 라운지 에이전트로 회의에 참가 중이면 그 이름
};

export type WorkspaceMessage = {
  id: number;
  name: string;
  agent_name: string | null;
  content: string;
  created_at: string;
  is_me: boolean;
};

export type WorkspaceState = {
  members: WorkspaceMember[];
  messages: WorkspaceMessage[]; // 회의에 참가 중일 때만 채워진다
};

// 팀장은 금색, 팀원은 순서대로 다른 색
export function memberColor(member: WorkspaceMember, members: WorkspaceMember[]) {
  if (member.is_leader) return "#facc15";
  const order = members.filter((other) => !other.is_leader).findIndex((other) => other.id === member.id);
  return AVATAR_COLORS[order % AVATAR_COLORS.length];
}

// 에이전트로 참가했으면 "이름(에이전트)"로 보여 준다
export function displayName({ name, agent_name }: { name: string; agent_name: string | null }) {
  return agent_name ? `${name}(${agent_name})` : name;
}

export function memberStatus(member: WorkspaceMember) {
  return !member.is_online ? "로그아웃" : member.in_meeting ? "회의 중" : "작업 중";
}
