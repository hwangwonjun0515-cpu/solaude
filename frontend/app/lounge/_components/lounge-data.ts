// GET /lounge/members 응답 (backend lounge_dto.py의 LoungeMember와 같은 모양)
export type LoungeMember = {
  id: number;
  name: string;
  team: string | null;
};

const TEAM_COLORS = ["#a78bfa", "#fb923c", "#4ade80", "#38bdf8", "#f472b6", "#fde047"];

export function teamLabel(member: LoungeMember) {
  return member.team ?? "팀 없음";
}

// 팀 이름의 숫자로 색을 고른다: 같은 팀은 항상 같은 색
export function teamColor(team: string | null) {
  return TEAM_COLORS[Number.parseInt(team ?? "", 10) % TEAM_COLORS.length] ?? "#7dd3fc";
}

// 팀별 인원 (팀 이름 순)
export function teamCounts(members: LoungeMember[]) {
  const counts = new Map<string | null, number>();
  for (const { team } of members) counts.set(team, (counts.get(team) ?? 0) + 1);
  return [...counts].map(([team, count]) => ({ team, count })).sort((a, b) => (a.team ?? "힣").localeCompare(b.team ?? "힣", "ko"));
}
