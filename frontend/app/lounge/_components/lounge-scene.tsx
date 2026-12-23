"use client";

import { useRef, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";

import { cn } from "cn";

import { Ceiling, CityAndWalls, Floor, GLOW, Globe, Platform } from "./space";
import type { Avatar, LoungeAgent } from "./lounge-data";
import { DragControl, useDrag, type DragArea } from "./drag";
import { Character, type Mode, type Pose } from "./robot";
import type { RobotLook } from "./robot-look";

// ───────────────────────── 캐릭터 움직임 ─────────────────────────

// 위치는 가운데 지구본을 도는 각도·반지름으로 다룬다: 각도와 반지름만 바꾸면 받침대를 뚫고 지나갈 수 없다
type Walker = Pose & {
  angle: number;
  radius: number;
  targetAngle: number;
  targetRadius: number;
  until: number; // 이 시각이 지나면 다음 행동을 고른다
  hasRole: boolean; // 역할이 있으면 가끔 멈춰서 일한다
};

type Walkers = Map<number, Walker>;

const MIN_RADIUS = 4.7;
const MAX_RADIUS = 8.8;
const CHAT_DISTANCE = 2.2;
const PERSONAL_SPACE = 1.2;
const EMOTE: Record<Mode, string> = { walk: "", rest: "☕", dance: "🎵", wave: "👋", chat: "💬", focus: "🛠️", held: "", fall: "😱", fallen: "💫", rise: "", work: "💻", meet: "💬" };

function between(min: number, max: number) {
  return min + Math.random() * (max - min);
}

// 걷는 길은 원이 아니라 가로로 살짝 긴 타원이다
const STRETCH_X = 1.12;
const STRETCH_Z = 0.85;

function place(walker: Walker) {
  walker.x = Math.sin(walker.angle) * walker.radius * STRETCH_X;
  walker.z = Math.cos(walker.angle) * walker.radius * STRETCH_Z;
}

function spawn(index: number, count: number, hasRole: boolean): Walker {
  const angle = (index / count) * Math.PI * 2;
  const radius = index % 2 ? between(4.9, 6.2) : between(7.2, MAX_RADIUS);
  const walker: Walker = {
    angle,
    radius,
    targetAngle: angle,
    targetRadius: radius,
    speed: between(0.7, 1.2),
    heading: 0,
    mode: "rest",
    until: between(0, 3),
    hasRole,
    x: 0,
    z: 0,
  };
  place(walker);
  return walker;
}

function distance(a: Walker, b: Walker) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

function startWalk(walker: Walker, others: Walker[]) {
  // 세 번에 한 번은 다른 사람에게 다가가 대화할 기회를 만든다
  const friend = Math.random() < 0.35 ? others[Math.floor(Math.random() * others.length)] : undefined;
  if (friend && friend !== walker) {
    const turn = Math.atan2(Math.sin(friend.angle - walker.angle), Math.cos(friend.angle - walker.angle));
    walker.targetAngle = walker.angle + turn - Math.sign(turn) * (1.5 / friend.radius);
    walker.targetRadius = friend.radius;
  } else {
    walker.targetAngle = walker.angle + between(-1.6, 1.6);
    walker.targetRadius = between(MIN_RADIUS, MAX_RADIUS);
  }
  walker.mode = "walk";
}

// 도착하면: 가까이에 쉬는 사람이 있으면 대화, 없으면 일하기(역할이 있을 때)·쉬기·춤·인사 중 하나
function arrive(walker: Walker, others: Walker[], time: number) {
  walker.until = time + between(3, 7);
  const friend = others.find((other) => other !== walker && other.mode !== "walk" && !other.drag && distance(other, walker) < CHAT_DISTANCE);
  if (friend) {
    walker.mode = "chat";
    friend.mode = "chat";
    friend.until = walker.until;
    walker.heading = Math.atan2(friend.x - walker.x, friend.z - walker.z);
    friend.heading = walker.heading + Math.PI;
    return;
  }
  const dice = Math.random();
  if (walker.hasRole && Math.random() < 0.45) walker.mode = "focus";
  else walker.mode = dice < 0.5 ? "rest" : dice < 0.8 ? "dance" : "wave";
  walker.heading = between(-0.7, 0.7); // 대체로 화면 쪽을 본다
}

// 모든 캐릭터의 위치·행동을 한 프레임만큼 진행한다
function stepCrowd(walkers: Walkers, selectedId: number | null, time: number, delta: number) {
  const all = [...walkers.values()];

  for (const [id, walker] of walkers) {
    if (walker.drag) continue; // 끄는 동안에는 DragControl이 움직인다
    // 고른 캐릭터는 멈춰서 화면을 보고 손을 흔든다
    if (id === selectedId) {
      walker.mode = "wave";
      walker.heading = 0;
      walker.until = time + 1;
      continue;
    }
    if (walker.mode !== "walk") {
      if (time > walker.until) startWalk(walker, all);
      continue;
    }

    const oldX = walker.x;
    const oldZ = walker.z;
    const angleGap = walker.targetAngle - walker.angle;
    const radiusGap = walker.targetRadius - walker.radius;
    const left = Math.hypot(angleGap * walker.radius, radiusGap);
    const move = Math.min(left, walker.speed * delta);
    if (left < 0.05) {
      arrive(walker, all, time);
      continue;
    }
    walker.angle += (angleGap * move) / left;
    walker.radius += (radiusGap * move) / left;

    // 너무 가까우면 안쪽·바깥쪽으로 비켜 간다
    const blocker = all.find((other) => other !== walker && distance(other, walker) < PERSONAL_SPACE);
    if (blocker) {
      const side = walker.radius >= blocker.radius ? 1 : -1;
      walker.radius = THREE.MathUtils.clamp(walker.radius + side * delta * 1.2, MIN_RADIUS, MAX_RADIUS);
      // 비켜 갈 자리가 없으면 그 자리에서 멈춘다 (제자리걸음 방지)
      if (left < PERSONAL_SPACE) {
        arrive(walker, all, time);
        continue;
      }
    }
    place(walker);
    walker.heading = Math.atan2(walker.x - oldX, walker.z - oldZ);
  }
}

// 매 프레임 움직임을 계산한다. 그리는 쪽(Character, NameTags)은 결과만 읽는다
function Crowd({
  members,
  selectedId,
  animate,
  walkersRef,
}: {
  members: LoungeAgent[];
  selectedId: number | null;
  animate: boolean;
  walkersRef: RefObject<Walkers>;
}) {
  useFrame(({ clock }, delta) => {
    const walkers = walkersRef.current;
    members.forEach((member, index) => {
      if (!walkers.has(member.id)) walkers.set(member.id, spawn(index, members.length, member.role !== null));
    });
    // 다른 탭에 갔다 와도 순간이동하지 않게 한 번에 0.1초까지만 진행
    if (animate) stepCrowd(walkers, selectedId, clock.elapsedTime, Math.min(delta, 0.1));
  });
  return null;
}

// ───────────────────────── 끌어서 옮기기 ─────────────────────────

const STAY_SECONDS = 10; // 내려놓은 자리에 머무는 시간

function toWorld(x: number, z: number) {
  return { x: x * STRETCH_X, z: z * STRETCH_Z };
}

// 가운데 받침대와 벽 사이에서만 움직인다
const LOUNGE_AREA: DragArea<Walker> = {
  carry: 0,
  settle(worldX, worldZ, front) {
    const x = THREE.MathUtils.clamp(worldX / STRETCH_X, -MAX_RADIUS * 0.99, MAX_RADIUS * 0.99);
    const z = worldZ / STRETCH_Z;
    const outer = Math.sqrt(MAX_RADIUS ** 2 - x ** 2);
    const inner = Math.sqrt(Math.max(0, MIN_RADIUS ** 2 - x ** 2));
    // 받침대 앞뒤에서는 지금 있는 쪽(front)에 머문다. 위로 끌면 지구본 앞에서 들린다
    if (!inner) return toWorld(x, THREE.MathUtils.clamp(z, -outer, outer));
    return toWorld(x, front ? THREE.MathUtils.clamp(z, inner, outer) : THREE.MathUtils.clamp(z, -outer, -inner));
  },
  keep(worldX, worldZ) {
    const x = worldX / STRETCH_X;
    const z = worldZ / STRETCH_Z;
    const push = Math.max(1, MIN_RADIUS / Math.max(0.01, Math.hypot(x, z)));
    return toWorld(x * push, z * push);
  },
  land(walker, time) {
    const x = walker.x / STRETCH_X;
    const z = walker.z / STRETCH_Z;
    walker.angle = Math.atan2(x, z);
    walker.radius = Math.hypot(x, z);
    walker.mode = "rest";
    walker.until = time + STAY_SECONDS;
  },
};

// ───────────────────────── 라운지 가구 (캐릭터가 다니지 않는 바깥쪽 벽 앞) ─────────────────────────

export function Sofa({ color }: { color: string }) {
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, 0.32, 0]}>
        <boxGeometry args={[2.9, 0.34, 1]} />
        <meshStandardMaterial color="#1e3a5f" roughness={0.75} />
      </mesh>
      <mesh castShadow position={[0, 0.78, -0.42]}>
        <boxGeometry args={[2.9, 0.75, 0.24]} />
        <meshStandardMaterial color="#1e3a5f" roughness={0.75} />
      </mesh>
      {[-1.45, 1.45].map((x) => (
        <mesh key={x} castShadow position={[x, 0.52, 0]}>
          <boxGeometry args={[0.24, 0.66, 1.05]} />
          <meshStandardMaterial color="#27496d" roughness={0.7} />
        </mesh>
      ))}
      {[-0.7, 0.7].map((x) => (
        <mesh key={x} castShadow position={[x, 0.7, -0.2]} rotation={[-0.3, 0, x * 0.2]}>
          <boxGeometry args={[0.46, 0.42, 0.14]} />
          <meshStandardMaterial color={color} roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 0.12, 0.45]}>
        <boxGeometry args={[2.8, 0.03, 0.03]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
    </group>
  );
}

function CafeBar({ color }: { color: string }) {
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, 0.55, 0]}>
        <boxGeometry args={[3, 1.1, 0.7]} />
        <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh castShadow position={[0, 1.13, 0]}>
        <boxGeometry args={[3.2, 0.07, 0.9]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.55} roughness={0.22} />
      </mesh>
      {[0.25, 0.95].map((y) => (
        <mesh key={y} position={[0, y, 0.36]}>
          <boxGeometry args={[2.9, 0.03, 0.02]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      ))}
      {/* 커피 머신과 컵 */}
      <mesh castShadow position={[-0.9, 1.45, -0.05]}>
        <boxGeometry args={[0.6, 0.58, 0.45]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.7} roughness={0.2} />
      </mesh>
      <mesh position={[-0.9, 1.52, 0.185]}>
        <planeGeometry args={[0.4, 0.14]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      {[0.1, 0.45, 0.8].map((x) => (
        <mesh key={x} castShadow position={[x, 1.25, 0.1]}>
          <cylinderGeometry args={[0.08, 0.06, 0.16, 16]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

export function Plant() {
  return (
    <group>
      <mesh castShadow position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.32, 0.24, 0.6, 24]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.4} roughness={0.3} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((leaf) => (
        <mesh key={leaf} castShadow position={[Math.sin(leaf * 1.05) * 0.22, 1.05, Math.cos(leaf * 1.05) * 0.22]} rotation={[Math.cos(leaf * 1.05) * 0.4, 0, -Math.sin(leaf * 1.05) * 0.4]}>
          <coneGeometry args={[0.13, 1, 8]} />
          <meshStandardMaterial color={leaf % 2 ? "#15803d" : "#22a55b"} roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

// 각도 0 = 화면 뒤쪽 가운데. 모두 방 가운데를 바라본다
const FURNITURE = [
  { angle: -1.3, item: <Sofa color="#f472b6" /> },
  { angle: -1.02, item: <Plant /> },
  { angle: -0.74, item: <CafeBar color="#fb923c" /> },
  { angle: -0.48, item: <Plant /> },
  { angle: -0.22, item: <Sofa color="#38bdf8" /> },
  { angle: 0.22, item: <Sofa color="#4ade80" /> },
  { angle: 0.48, item: <Plant /> },
  { angle: 0.74, item: <CafeBar color="#22d3ee" /> },
  { angle: 1.3, item: <Sofa color="#a78bfa" /> },
];

function Furniture() {
  return FURNITURE.map(({ angle, item }) => (
    <group key={angle} position={[Math.sin(angle) * 12.4, 0, -Math.cos(angle) * 12.4]} rotation={[0, -angle, 0]}>
      {item}
    </group>
  ));
}

// 라운지와 작업장을 잇는 문: 문이나 이름표를 누르면 이동한다
export function Portal({
  angle,
  radius,
  color,
  labelRef,
  onEnter,
}: {
  angle: number;
  radius: number;
  color: string;
  labelRef: RefObject<HTMLButtonElement | null>;
  onEnter: () => void;
}) {
  const pointRef = useRef(new THREE.Vector3());
  useFrame(({ camera, size }) => {
    const label = labelRef.current;
    if (!label) return;
    const point = pointRef.current.set(Math.sin(angle) * radius, 3.2, -Math.cos(angle) * radius).project(camera);
    label.style.transform = `translate(${((point.x + 1) / 2) * size.width}px, ${((1 - point.y) / 2) * size.height}px) translate(-50%, -50%)`;
    label.style.visibility = point.z < 1 ? "visible" : "hidden";
  });
  return (
    <group position={[Math.sin(angle) * radius, 0, -Math.cos(angle) * radius]} rotation={[0, -angle, 0]}>
      <group
        onClick={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "";
          onEnter();
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        {[-0.85, 0.85].map((x) => (
          <mesh key={x} castShadow position={[x, 1.3, 0]}>
            <boxGeometry args={[0.16, 2.6, 0.24]} />
            <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} emissive={color} emissiveIntensity={0.5} />
          </mesh>
        ))}
        <mesh castShadow position={[0, 2.66, 0]}>
          <boxGeometry args={[1.86, 0.16, 0.24]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} emissive={color} emissiveIntensity={0.5} />
        </mesh>
        <mesh position={[0, 1.3, 0]}>
          <planeGeometry args={[1.54, 2.56]} />
          <meshBasicMaterial color={color} {...GLOW} opacity={0.45} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

// 문 위 이름표: 위치는 Portal이 매 프레임 옮긴다
export function PortalButton({ color, label, labelRef, onEnter }: { color: string; label: string; labelRef: RefObject<HTMLButtonElement | null>; onEnter: () => void }) {
  return (
    <button
      ref={labelRef}
      type="button"
      onClick={onEnter}
      className="pointer-events-auto absolute top-0 left-0 w-max rounded-lg border bg-slate-950/80 px-3 py-1 text-sm font-bold whitespace-nowrap text-white will-change-transform hover:brightness-125 focus-visible:outline-2 focus-visible:outline-cyan-300"
      style={{ borderColor: color, visibility: "hidden", zIndex: 1001 }}
    >
      {label}
    </button>
  );
}

// ───────────────────────── 이름표 ─────────────────────────

const LABEL_HEIGHT = 2.05;
const CROWN_HEIGHT = 0.3; // OWNER는 왕관만큼 이름표를 올린다

// 매 프레임 머리 위 3D 위치를 화면 좌표로 바꿔 이름표를 옮기고, 지금 하는 행동을 이모지로 보여 준다
export function NameTags({
  members,
  ownerId,
  walkersRef,
  tagsRef,
}: {
  members: Avatar[];
  ownerId?: number;
  walkersRef: RefObject<Map<number, Pose>>;
  tagsRef: RefObject<Map<number, HTMLButtonElement>>;
}) {
  const pointRef = useRef(new THREE.Vector3());
  useFrame(({ camera, size }) => {
    const point = pointRef.current;
    for (const { id } of members) {
      const walker = walkersRef.current.get(id);
      const tag = tagsRef.current.get(id);
      if (!tag) continue;
      if (!walker || walker.hidden) {
        tag.style.visibility = "hidden";
        continue;
      }
      point.set(walker.x, LABEL_HEIGHT + (id === ownerId ? CROWN_HEIGHT : 0) + (walker.y ?? 0), walker.z);
      const away = camera.position.distanceTo(point);
      point.project(camera);
      const x = ((point.x + 1) / 2) * size.width;
      const y = ((1 - point.y) / 2) * size.height;
      const scale = THREE.MathUtils.clamp(15 / away, 0.7, 1.15);
      tag.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`;
      tag.style.visibility = point.z < 1 ? "visible" : "hidden";
      tag.style.zIndex = String(Math.round(1000 - away * 10));
      const emote = tag.lastElementChild;
      if (emote && emote.textContent !== EMOTE[walker.mode]) emote.textContent = EMOTE[walker.mode];
    }
  });
  return null;
}

// ───────────────────────── 장면 전체 ─────────────────────────

export type LoungeSceneProps = {
  members: LoungeAgent[];
  lookOf: (agent: LoungeAgent) => RobotLook;
  labelOf: (agent: LoungeAgent) => string;
  rankOf: (agent: LoungeAgent) => Badge | undefined;
  selectedId: number | null;
  animate: boolean;
  onSelect: (id: number) => void;
  onEnterWorkspace: () => void;
};

export default function LoungeScene({ members, lookOf, labelOf, rankOf, selectedId, animate, onSelect, onEnterWorkspace }: LoungeSceneProps) {
  const walkers = useRef<Walkers>(new Map());
  const tags = useRef(new Map<number, HTMLButtonElement>());
  const portalLabel = useRef<HTMLButtonElement>(null);
  const { grabRef, draggedRef, grab, select } = useDrag(onSelect);

  return (
    <div className="relative size-full">
      <Canvas shadows="percentage" dpr={[1, 1.75]} camera={{ position: [0, 6.2, 18.5], fov: 44, near: 0.1, far: 120 }} gl={{ antialias: true }}>
        <color attach="background" args={["#020617"]} />
        <fog attach="fog" args={["#020617", 24, 50]} />
        <ambientLight intensity={0.45} color="#93c5fd" />
        <hemisphereLight args={["#1e3a8a", "#020617", 0.8]} />
        <spotLight
          position={[0, 8.6, 3]}
          angle={1.1}
          penumbra={0.7}
          intensity={150}
          distance={30}
          color="#bfdbfe"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[0, 6, 12]} intensity={1} color="#e0f2fe" />

        <CityAndWalls />
        <Ceiling animate={animate} />
        <Floor />
        <Platform animate={animate} />
        <Globe animate={animate} />
        <Furniture />
        <Portal angle={1.02} radius={12.2} color="#facc15" labelRef={portalLabel} onEnter={onEnterWorkspace} />
        <Crowd members={members} selectedId={selectedId} animate={animate} walkersRef={walkers} />
        {members.map((member) => (
          <Character key={member.id} member={member} look={lookOf(member)} selected={member.id === selectedId} animate={animate} walkersRef={walkers} onSelect={({ id }) => select(id)} onGrab={grab} />
        ))}
        <DragControl walkersRef={walkers} grabRef={grabRef} draggedRef={draggedRef} area={LOUNGE_AREA} />
        <NameTags members={members} ownerId={members.find((member) => lookOf(member).kind === "owner")?.id} walkersRef={walkers} tagsRef={tags} />

        {/* 시점은 정면으로 고정: 회전 없이 휠 확대·축소만 */}
        <OrbitControls makeDefault enableRotate={false} enablePan={false} enableDamping dampingFactor={0.06} minDistance={9} maxDistance={24} target={[0, 2.4, 0]} />
      </Canvas>

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <PortalButton color="#facc15" label="작업장으로 →" labelRef={portalLabel} onEnter={onEnterWorkspace} />
        <NameButtons members={members} selectedId={selectedId} colorOf={(agent) => lookOf(agent).color} labelOf={labelOf} badgeOf={rankOf} tagsRef={tags} onSelect={select} onGrab={grab} />
      </div>
    </div>
  );
}

type Badge = { text: string; color: string };

// 이름표 버튼: 위치는 NameTags가 매 프레임 옮긴다
export function NameButtons<T extends Avatar>({
  members,
  selectedId,
  colorOf,
  labelOf,
  badgeOf,
  tagsRef,
  onSelect,
  onGrab,
}: {
  members: T[];
  selectedId: number | null;
  colorOf: (member: T) => string;
  labelOf: (member: T) => string;
  badgeOf?: (member: T) => Badge | undefined; // 이름 앞의 OWNER·ADMIN 표시
  tagsRef: RefObject<Map<number, HTMLButtonElement>>;
  onSelect: (id: number) => void;
  onGrab?: (id: number, event: PointerEvent) => void;
}) {
  return members.map((member) => {
    const badge = badgeOf?.(member);
    return (
      <button
        key={member.id}
        ref={(element) => {
          if (element) tagsRef.current.set(member.id, element);
          else tagsRef.current.delete(member.id);
        }}
        type="button"
        onClick={() => onSelect(member.id)}
        onPointerDown={(event) => onGrab?.(member.id, event.nativeEvent)}
        aria-label={`${member.name} (${labelOf(member)})`}
        className={cn(
          "pointer-events-auto absolute top-0 left-0 flex w-max touch-none items-center gap-1.5 rounded-full border bg-slate-950/75 px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-slate-100 backdrop-blur-sm will-change-transform hover:brightness-125 focus-visible:outline-2 focus-visible:outline-cyan-300",
          member.id === selectedId ? "border-cyan-200" : "border-sky-300/50",
        )}
        style={{ visibility: "hidden" }}
      >
        <span className="size-2 rounded-full" style={{ backgroundColor: colorOf(member), boxShadow: `0 0 6px ${colorOf(member)}` }} aria-hidden />
        {badge && (
          <span className="rounded px-1 text-[10px] font-extrabold tracking-wider text-slate-950" style={{ backgroundColor: badge.color }}>
            {badge.text}
          </span>
        )}
        {member.name}
        <span aria-hidden />
      </button>
    );
  });
}
