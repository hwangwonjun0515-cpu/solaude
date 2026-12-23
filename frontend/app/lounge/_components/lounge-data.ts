// 캐릭터 한 명을 그리는 데 필요한 값 (라운지 에이전트·작업장 팀원 공통)
export type Avatar = { id: number; name: string };

// GET /lounge/agents 응답 (backend lounge_dto.py의 LoungeAgent와 같은 모양)
// role이 null이면 아직 역할을 정하지 않은 에이전트
export type LoungeAgent = Avatar & {
  role: string | null;
  path: string | null;
};

export const AVATAR_COLORS = ["#38bdf8", "#4ade80", "#f472b6", "#a78bfa", "#fb923c", "#22d3ee"];

export function agentLabel(agent: LoungeAgent) {
  return agent.role ?? "역할 미정";
}

// 역할이 있는 에이전트는 금색으로 눈에 띄게 한다
export function agentColor(agent: LoungeAgent) {
  return agent.role ? "#facc15" : AVATAR_COLORS[agent.id % AVATAR_COLORS.length];
}
