// 로봇의 겉모습을 정하는 규칙. 이름·역할은 서버에서 받은 값을 읽기만 하고 바꾸지 않는다

export type RobotKind = "owner" | "admin" | "agent";

// symbol = 홀로그램 화면에 띄우는 글자, color = 에이전트의 포인트 색
const GEARS = {
  game: { symbol: "●▲■", color: "#d946ef" },
  persona: { symbol: "四柱", color: "#a78bfa" },
  mail: { symbol: "@", color: "#38bdf8" },
  design: { symbol: "Aa", color: "#f472b6" },
  blueprint: { symbol: "◇", color: "#fb923c" },
  database: { symbol: "SQL", color: "#34d399" },
  terminal: { symbol: ">_", color: "#a3e635" },
  modules: { symbol: "{ }", color: "#fb7185" },
  code: { symbol: "</>", color: "#22d3ee" },
  manage: { symbol: "☰", color: "#60a5fa" },
  general: { symbol: "◎", color: "#94a3b8" },
} as const;

export type Gear = keyof typeof GEARS;

export type RobotLook = {
  kind: RobotKind;
  color: string;
  gear: Gear | null; // null이면 장비가 없는 기본 로봇
};

// 위에서부터 먼저 맞는 장비를 쓴다. 맞는 것이 없으면 general
const GEAR_WORDS: [RegExp, Gear][] = [
  [/게임|게이머/, "game"],
  [/사주|persona/i, "persona"],
  [/메일/, "mail"],
  [/디자인|퍼블리셔/, "design"],
  [/설계|아키텍트/, "blueprint"],
  [/DB/i, "database"],
  [/개발 ?1|디벨로퍼/, "terminal"],
  [/개발 ?2|데브옵스/, "modules"],
  [/개발/, "code"],
];

export const OWNER_COLOR = "#facc15";
export const ADMIN_COLOR = "#3b82f6";
const UNASSIGNED_COLOR = "#64748b";

export function gearOf(text: string): Gear {
  return GEAR_WORDS.find(([words]) => words.test(text))?.[1] ?? "general";
}

export function gearSymbol(gear: Gear) {
  return GEARS[gear].symbol;
}

// 역할이 있으면 이름·역할에 맞는 장비와 색, 없으면 장비 없는 회색 로봇
export function agentLook({ name, role }: { name: string; role: string | null }): RobotLook {
  if (!role) return { kind: "agent", color: UNASSIGNED_COLOR, gear: null };
  const gear = gearOf(`${name} ${role}`);
  return { kind: "agent", color: GEARS[gear].color, gear };
}
