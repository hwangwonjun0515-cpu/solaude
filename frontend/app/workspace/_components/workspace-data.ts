import { AVATAR_COLORS, type Avatar } from "@/app/lounge/_components/lounge-data";
import { ADMIN_COLOR, gearOf, OWNER_COLOR, type RobotLook } from "@/app/lounge/_components/robot-look";

// GET /workspace/state 응답 (backend workspace_dto.py의 WorkspaceState와 같은 모양)
export type WorkspaceMember = Avatar & {
  team: string;
  is_leader: boolean;
  is_me: boolean;
  is_online: boolean;
  in_meeting: boolean;
  agent_name: string | null; // 라운지 에이전트로 회의에 참가 중이면 그 이름
};

// GET /workspace/agents 응답 (backend workspace_dto.py의 WorkspaceAgent와 같은 모양)
export type WorkspaceAgent = { name: string; role: string };

export type WorkspaceMessage = {
  id: number;
  name: string;
  agent_name: string | null;
  content: string;
  created_at: string;
  is_me: boolean;
  file_name: string | null; // 있으면 파일 대화이고 content는 비어 있다
  file_size: number | null;
};

// 주인이 캐릭터를 옮긴 기록 한 번: 높이 height에서 (x, z) 자리에 내려놓았다
export type WorkspaceMove = { id: number; member_id: number; x: number; z: number; height: number };

export type WorkspaceState = {
  members: WorkspaceMember[];
  messages: WorkspaceMessage[]; // 회의에 참가 중일 때만 채워진다
  moves: WorkspaceMove[]; // 최근 몇 초 동안의 기록만
};

// 방 색: 팀장은 금색, 팀원은 순서대로 다른 색
export function memberColor(member: WorkspaceMember, members: WorkspaceMember[]) {
  if (member.is_leader) return OWNER_COLOR;
  const order = members.filter((other) => !other.is_leader).findIndex((other) => other.id === member.id);
  return AVATAR_COLORS[order % AVATAR_COLORS.length];
}

// 팀장(is_leader)은 users.is_owner인 OWNER이고, 나머지 우리 팀원은 모두 ADMIN이다
export function memberRank(member: WorkspaceMember) {
  return member.is_leader ? { text: "OWNER", color: OWNER_COLOR } : { text: "ADMIN", color: ADMIN_COLOR };
}

// 에이전트로 회의에 참가하면 그 에이전트의 홀로그램을 함께 띄운다
export function memberLook(member: WorkspaceMember): RobotLook {
  if (!member.is_leader) return { kind: "admin", color: ADMIN_COLOR, gear: member.agent_name ? gearOf(member.agent_name) : "manage" };
  return { kind: "owner", color: OWNER_COLOR, gear: member.agent_name ? gearOf(member.agent_name) : null };
}

// 에이전트로 참가했으면 "이름(에이전트)"로 보여 준다
export function displayName({ name, agent_name }: { name: string; agent_name: string | null }) {
  return agent_name ? `${name}(${agent_name})` : name;
}

export function memberStatus(member: WorkspaceMember) {
  return !member.is_online ? "로그아웃" : member.in_meeting ? "회의 중" : "작업 중";
}
