"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";

import { CityAndWalls, Floor, GLOW } from "@/app/lounge/_components/space";
import { NameButtons, NameTags, Plant, Portal, PortalButton, Sofa } from "@/app/lounge/_components/lounge-scene";
import { DragControl, useDrag, type DragArea } from "@/app/lounge/_components/drag";
import { Character, type Pose } from "@/app/lounge/_components/robot";
import { OWNER_COLOR } from "@/app/lounge/_components/robot-look";
import { displayName, memberColor, memberLook, memberRank, memberStatus, type WorkspaceMember, type WorkspaceMove } from "./workspace-data";

// ───────────────────────── 방 배치 ─────────────────────────
// 모든 위치는 가운데를 기준으로 한 각도·반지름이다. 각도 0 = 화면 뒤쪽 가운데

const ROOM_INNER = 4.4;
const ROOM_OUTER = 10.2;
const DESK_RADIUS = 6.9;
const CHAIR_BACK = 0.62; // 책상에서 의자까지
const CORRIDOR = 3.75; // 회의실과 방 사이 복도
const MEETING_RADIUS = 3.1;
const SEAT_RADIUS = 1.95;
const OUTSIDE = 13.6; // 로그아웃하면 여기까지 걸어 나간 뒤 사라진다

type Room = {
  member: WorkspaceMember;
  color: string;
  angle: number; // 방 가운데
  half: number; // 방 너비의 절반
  door: number; // 문 위치 (복도 쪽 앞문, 바깥쪽 현관문)
  entrance: number; // 회의실로 들어가는 틈
};

function toXZ(angle: number, radius: number) {
  return { x: Math.sin(angle) * radius, z: -Math.cos(angle) * radius };
}

// 사람마다 부채꼴 방 하나. 팀장 방은 뒤쪽 가운데에 더 넓게 둔다
function makeRooms(members: WorkspaceMember[]): Room[] {
  const others = members.filter((member) => !member.is_leader);
  const leaders = members.filter((member) => member.is_leader);
  const middle = Math.floor(others.length / 2);
  const order = [...others.slice(0, middle), ...leaders, ...others.slice(middle)];
  const weight = (member: WorkspaceMember) => (member.is_leader ? 1.3 : 1);
  const unit = (Math.PI * 2) / order.reduce((sum, member) => sum + weight(member), 0);

  const widths = order.map((member) => weight(member) * unit);
  const starts = widths.map((_, index) => widths.slice(0, index).reduce((sum, width) => sum + width, 0));
  const center = (index: number) => starts[index] + widths[index] / 2;
  return order.map((member, index) => {
    const angle = center(index) - center(middle);
    const half = widths[index] / 2;
    return {
      member,
      color: memberColor(member, members),
      angle,
      half: half - 0.03,
      door: angle + half * 0.5,
      entrance: angle + half,
    };
  });
}

// 회의실 의자는 뒤쪽 가운데(각도 0)부터 차례로 놓는다. 팀장이 그 자리(상석)에 앉고 나머지는 방 순서대로 앉는다
function seatAngleOf(rooms: Room[], index: number) {
  const chairs = Math.max(6, rooms.length);
  const seat = (order: number) => Math.floor((order * chairs) / rooms.length);
  const head = Math.max(0, rooms.findIndex((room) => room.member.is_leader));
  return ((seat(index) - seat(head)) / chairs) * Math.PI * 2;
}

// ───────────────────────── 움직임: 바깥 ↔ 내 방 ↔ 회의실 ─────────────────────────

type Point = { angle: number; radius: number };
type Place = "out" | "desk" | "meeting";
type Worker = Pose & Point & { path: Point[]; place: Place; lost?: boolean }; // lost: 끌려가 내려진 뒤 아직 돌아갈 길을 정하지 않음

function placeOf(member: WorkspaceMember): Place {
  return !member.is_online ? "out" : member.in_meeting ? "meeting" : "desk";
}

// 책상 옆(두 문 사이)에서 각 장소까지 가는 길. 각도와 반지름을 따로 움직여 책상·벽·탁자를 뚫지 않는다
function pathFromHub(room: Room, seatAngle: number, place: Place): Point[] {
  if (place === "out") return [{ angle: room.door, radius: OUTSIDE }];
  if (place === "desk") return [{ angle: room.angle, radius: DESK_RADIUS + CHAIR_BACK }];
  return [
    { angle: room.door, radius: CORRIDOR },
    { angle: room.entrance, radius: CORRIDOR },
    { angle: room.entrance, radius: SEAT_RADIUS + 0.5 },
    { angle: seatAngle, radius: SEAT_RADIUS + 0.5 },
    { angle: seatAngle, radius: SEAT_RADIUS },
  ];
}

// 내려진 자리에서 원래 자리로 돌아가는 길. 그 방의 문으로 나와 복도를 따라간다
function pathBack(worker: Worker, rooms: Room[], own: Room, seatAngle: number, place: Place): Point[] {
  const { angle, radius } = worker;
  const gap = (to: number) => Math.abs(Math.atan2(Math.sin(to - angle), Math.cos(to - angle)));
  const inMeeting = radius < MEETING_RADIUS;
  if (inMeeting && place === "meeting") return [{ angle, radius: SEAT_RADIUS + 0.5 }, ...pathFromHub(own, seatAngle, place).slice(3)];
  const here = rooms.reduce((best, room) => (gap(room.angle) - room.half < gap(best.angle) - best.half ? room : best));
  if (radius > ROOM_INNER && here === own && place === "desk") return [{ angle: own.door, radius }, { angle: own.door, radius: DESK_RADIUS + CHAIR_BACK }, ...pathFromHub(own, seatAngle, place)];

  const exit = inMeeting ? rooms.reduce((best, room) => (gap(room.entrance) < gap(best.entrance) ? room : best)).entrance : radius > ROOM_INNER ? here.door : angle;
  const toCorridor = [{ angle: exit, radius: inMeeting ? SEAT_RADIUS + 0.5 : radius }, { angle: exit, radius: CORRIDOR }];
  const rest = pathFromHub(own, seatAngle, place);
  if (place === "meeting") return [...toCorridor, ...rest.slice(1)];
  return [...toCorridor, { angle: own.door, radius: CORRIDOR }, { angle: own.door, radius: DESK_RADIUS + CHAIR_BACK }, ...rest];
}

// 끌 수 있는 범위: 원탁 위와 바깥벽은 피한다. 위에서 내려다보는 화면이라 항상 조금 들고 다닌다
const TABLE_EDGE = 1.75;
const FLOOR_EDGE = 11.5;
const WORKSPACE_AREA: DragArea<Worker> = {
  carry: 1.4,
  settle(x, z) {
    const radius = Math.hypot(x, z) || 0.01;
    const scale = THREE.MathUtils.clamp(radius, TABLE_EDGE, FLOOR_EDGE) / radius;
    return { x: x * scale, z: z * scale };
  },
  keep: (x, z) => ({ x, z }),
  land(worker) {
    worker.angle = Math.atan2(worker.x, -worker.z);
    worker.radius = Math.max(TABLE_EDGE, Math.hypot(worker.x, worker.z));
    worker.path = [];
    worker.lost = true;
  },
};

// 주인이 옮긴 캐릭터를 팀원 화면에서 똑같이 다시 보여 준다. 화면을 열기 전에 옮긴 것은 건너뛴다
function MoveReplay({ moves, workersRef }: { moves: WorkspaceMove[]; workersRef: RefObject<Map<number, Worker>> }) {
  const lastId = useRef<number | null>(null);
  useEffect(() => {
    const seen = lastId.current;
    lastId.current = Math.max(seen ?? 0, ...moves.map((move) => move.id));
    if (seen === null) return;
    for (const { id, member_id, x, z, height } of moves) {
      const worker = workersRef.current.get(member_id);
      if (id <= seen || !worker || worker.hidden) continue;
      worker.heading = 0;
      worker.drag = { phase: "held", x, z, y: height, velocity: 0, until: 0, replay: true };
    }
  }, [moves, workersRef]);
  return null;
}

function walk(worker: Worker, delta: number) {
  const target = worker.path[0];
  const turn = target.angle - worker.angle;
  const angleGap = Math.atan2(Math.sin(turn), Math.cos(turn));
  const radiusGap = target.radius - worker.radius;
  const left = Math.hypot(angleGap * worker.radius, radiusGap);
  const move = Math.min(left, worker.speed * delta);
  if (left < 0.03) {
    worker.angle = target.angle;
    worker.radius = target.radius;
    worker.path.shift();
  } else {
    worker.angle += (angleGap * move) / left;
    worker.radius += (radiusGap * move) / left;
  }
  const next = toXZ(worker.angle, worker.radius);
  if (Math.hypot(next.x - worker.x, next.z - worker.z) > 0.001) worker.heading = Math.atan2(next.x - worker.x, next.z - worker.z);
  worker.x = next.x;
  worker.z = next.z;
}

function Crew({ rooms, animate, workersRef }: { rooms: Room[]; animate: boolean; workersRef: RefObject<Map<number, Worker>> }) {
  useFrame((_, delta) => {
    const workers = workersRef.current;
    rooms.forEach((room, index) => {
      const place = placeOf(room.member);
      const seatAngle = seatAngleOf(rooms, index);
      let worker = workers.get(room.member.id);

      // 화면을 처음 열었거나 움직임을 끈 상태면 걷지 않고 바로 그 자리에 둔다
      if (!worker || (!animate && !worker.drag && (worker.lost || worker.place !== place || worker.path.length))) {
        const spot = pathFromHub(room, seatAngle, place).at(-1) ?? { angle: room.angle, radius: DESK_RADIUS };
        worker = { ...spot, ...toXZ(spot.angle, spot.radius), heading: -spot.angle, mode: "work", speed: 1.8 + (index % 3) * 0.15, path: [], place };
        workers.set(room.member.id, worker);
      }

      if (worker.drag) return; // 끄는 동안에는 DragControl이 움직인다
      if (worker.lost) {
        worker.path = pathBack(worker, rooms, room, seatAngle, place);
        worker.place = place;
        worker.lost = false;
      }
      // 걷는 중에는 끝까지 간 다음에 다시 정한다
      if (!worker.path.length && worker.place !== place) {
        const back = pathFromHub(room, seatAngle, worker.place).slice(0, -1).reverse();
        worker.path = [...back, { angle: room.door, radius: DESK_RADIUS + CHAIR_BACK }, ...pathFromHub(room, seatAngle, place)];
        worker.place = place;
      }
      if (worker.path.length) {
        worker.mode = "walk";
        walk(worker, Math.min(delta, 0.1));
      } else {
        worker.mode = worker.place === "meeting" ? "meet" : "work";
        worker.heading = -worker.angle; // 가운데를 바라본다
      }
      worker.hidden = worker.place === "out" && !worker.path.length;
    });
  });
  return null;
}

// ───────────────────────── 개인 방 ─────────────────────────

function Chair({ color }: { color: string }) {
  return (
    <group>
      <mesh castShadow position={[0, 0.3, 0]}>
        <boxGeometry args={[0.5, 0.08, 0.46]} />
        <meshStandardMaterial color="#1e3a5f" roughness={0.7} />
      </mesh>
      <mesh castShadow position={[0, 0.66, -0.3]}>
        <boxGeometry args={[0.48, 0.6, 0.06]} />
        <meshStandardMaterial color="#27496d" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.97, -0.3]}>
        <boxGeometry args={[0.48, 0.025, 0.07]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.14, 0]}>
        <cylinderGeometry args={[0.05, 0.2, 0.28, 16]} />
        <meshStandardMaterial color="#64748b" metalness={0.9} roughness={0.25} />
      </mesh>
    </group>
  );
}

// 책상 한 자리: +z가 방 가운데 쪽, 의자는 바깥쪽
function DeskSet({ color }: { color: string }) {
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, 0.74, 0.05]}>
        <boxGeometry args={[1.5, 0.06, 0.7]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.55} roughness={0.25} />
      </mesh>
      {[-0.68, 0.68].map((side) => (
        <mesh key={side} castShadow position={[side, 0.36, 0.05]}>
          <boxGeometry args={[0.07, 0.72, 0.62]} />
          <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[0, 0.74, 0.405]}>
        <boxGeometry args={[1.5, 0.03, 0.02]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      {/* 노트북: 화면은 앉은 사람 쪽 */}
      <mesh castShadow position={[0, 0.78, 0.02]}>
        <boxGeometry args={[0.46, 0.02, 0.3]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.25} />
      </mesh>
      <group position={[0, 0.92, 0.22]} rotation={[0.25, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.46, 0.3, 0.02]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0, -0.012]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.42, 0.26]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      </group>
      <group position={[0, 0, -CHAIR_BACK]}>
        <Chair color={color} />
      </group>
    </group>
  );
}

// 부채꼴 유리벽 (y 0 ~ height). 가운데 각도와 절반 너비로 그린다
function GlassArc({ radius, angle, half, height, color }: { radius: number; angle: number; half: number; height: number; color: string }) {
  const arc = [48, 1, true, Math.PI - angle - half, half * 2] as const;
  return (
    <group>
      <mesh position={[0, height / 2, 0]}>
        <cylinderGeometry args={[radius, radius, height, ...arc]} />
        <meshBasicMaterial color={color} {...GLOW} opacity={0.12} side={THREE.DoubleSide} />
      </mesh>
      {[0.05, height].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[radius, radius, 0.05, ...arc]} />
          <meshBasicMaterial color={color} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

const WALL_HEIGHT = 1.3;
const DOOR_WIDTH = 1.3;

// 문을 비운 부채꼴 벽 + 여닫이문. 누가 걸어서 가까이 오면 문이 열린다
function WallWithDoor({ room, radius, workersRef }: { room: Room; radius: number; workersRef: RefObject<Map<number, Worker>> }) {
  const hinge = useRef<THREE.Group>(null);
  const { color, angle, half, door } = room;
  const doorHalf = DOOR_WIDTH / 2 / radius;
  const doorway = toXZ(door, radius);
  const edge = toXZ(door - doorHalf, radius);

  useFrame((_, delta) => {
    if (!hinge.current) return;
    const near = [...workersRef.current.values()].some((worker) => worker.path.length > 0 && !worker.drag && Math.hypot(worker.x - doorway.x, worker.z - doorway.z) < 1.6);
    hinge.current.rotation.y = THREE.MathUtils.lerp(hinge.current.rotation.y, near ? 1.7 : 0, Math.min(1, delta * 7));
  });

  return (
    <group>
      {[
        [angle - half, door - doorHalf],
        [door + doorHalf, angle + half],
      ].map(([from, to]) => (to > from ? <GlassArc key={from} radius={radius} angle={(from + to) / 2} half={(to - from) / 2} height={WALL_HEIGHT} color={color} /> : null))}
      <group position={[edge.x, 0, edge.z]} rotation={[0, -door, 0]}>
        <group ref={hinge}>
          <mesh castShadow position={[DOOR_WIDTH / 2, WALL_HEIGHT / 2, 0]}>
            <boxGeometry args={[DOOR_WIDTH - 0.06, WALL_HEIGHT, 0.07]} />
            <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4} emissive={color} emissiveIntensity={0.35} />
          </mesh>
          <mesh position={[DOOR_WIDTH - 0.2, WALL_HEIGHT * 0.5, 0]}>
            <sphereGeometry args={[0.07, 16, 16]} />
            <meshBasicMaterial color="#f8fafc" toneMapped={false} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function PrivateRoom({ room, workersRef }: { room: Room; workersRef: RefObject<Map<number, Worker>> }) {
  const { member, color, angle, half } = room;
  const at = (turn: number, radius: number) => {
    const { x, z } = toXZ(angle + turn, radius);
    return { position: [x, 0, z] as const, rotation: [0, -(angle + turn), 0] as const };
  };

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[ROOM_INNER, ROOM_OUTER, 64, 1, Math.PI / 2 - angle - half, half * 2]} />
        <meshBasicMaterial color={color} {...GLOW} opacity={member.is_online ? 0.2 : 0.06} />
      </mesh>
      {/* 복도 쪽 앞벽과 바깥쪽 현관벽, 양옆 벽 */}
      {[ROOM_INNER, ROOM_OUTER].map((radius) => (
        <WallWithDoor key={radius} room={room} radius={radius} workersRef={workersRef} />
      ))}
      {[-half, half].map((side) => (
        <group key={side} {...at(side, (ROOM_INNER + ROOM_OUTER) / 2)}>
          <mesh position={[0, WALL_HEIGHT / 2, 0]}>
            <boxGeometry args={[0.04, WALL_HEIGHT, ROOM_OUTER - ROOM_INNER]} />
            <meshBasicMaterial color={color} {...GLOW} opacity={0.12} />
          </mesh>
          {[0.05, WALL_HEIGHT].map((y) => (
            <mesh key={y} position={[0, y, 0]}>
              <boxGeometry args={[0.05, 0.05, ROOM_OUTER - ROOM_INNER]} />
              <meshBasicMaterial color={color} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
      {/* 가구: 책상, 화분, 팀장 방에는 손님용 소파까지 */}
      <group {...at(0, DESK_RADIUS)}>
        <DeskSet color={color} />
      </group>
      <group {...at(-half * 0.78, ROOM_OUTER - 0.8)}>
        <Plant />
      </group>
      {member.is_leader && (
        <group {...at(0, ROOM_OUTER - 0.8)}>
          <Sofa color={color} />
        </group>
      )}
    </group>
  );
}

// 유리벽은 방마다 한 장, 방과 방 사이 쪽은 비워 입구로 쓴다
function MeetingRoom({ rooms, animate }: { rooms: Room[]; animate: boolean }) {
  const hologram = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (animate && hologram.current) hologram.current.rotation.y += delta * 0.5;
  });
  const chairs = Math.max(6, rooms.length);

  return (
    <group>
      <mesh receiveShadow position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[MEETING_RADIUS, 96]} />
        <meshStandardMaterial color="#12305a" metalness={0.4} roughness={0.5} />
      </mesh>
      {rooms.map((room) => (
        <GlassArc key={room.member.id} radius={MEETING_RADIUS} angle={room.angle} half={Math.max(0.05, room.half - 0.22)} height={WALL_HEIGHT} color="#7dd3fc" />
      ))}
      {/* 원탁 */}
      <mesh castShadow receiveShadow position={[0, 0.74, 0]}>
        <cylinderGeometry args={[1.3, 1.3, 0.08, 64]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.55} roughness={0.22} />
      </mesh>
      <mesh castShadow position={[0, 0.36, 0]}>
        <cylinderGeometry args={[0.35, 0.6, 0.7, 48]} />
        <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.79, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.5, 0.56, 64]} />
        <meshBasicMaterial color="#0ea5e9" toneMapped={false} />
      </mesh>
      <mesh ref={hologram} position={[0, 1.08, 0]}>
        <icosahedronGeometry args={[0.26, 1]} />
        <meshBasicMaterial color="#7dd3fc" wireframe {...GLOW} opacity={0.8} />
      </mesh>
      {Array.from({ length: chairs }, (_, index) => {
        const angle = (index / chairs) * Math.PI * 2;
        const { x, z } = toXZ(angle, SEAT_RADIUS);
        return (
          <group key={index} position={[x, 0, z]} rotation={[0, -angle, 0]}>
            <Chair color={index === 0 ? OWNER_COLOR : "#7dd3fc"} />
          </group>
        );
      })}
      <pointLight position={[0, 2.6, 0]} color="#7dd3fc" intensity={14} distance={6} />
    </group>
  );
}

// ───────────────────────── 표지판 ─────────────────────────

const SIGN =
  "absolute top-0 left-0 w-max rounded-lg border bg-slate-950/80 px-3 py-1 text-sm font-bold tracking-wide whitespace-nowrap text-white will-change-transform";

function roomName({ member }: Room) {
  return member.is_leader ? `👑 팀장 ${member.name}의 방` : `${member.name}의 방`;
}

// 표지판(회의실 + 개인 방)을 매 프레임 3D 위치에 맞춰 옮기고, 회의실 표지판에는 참가 인원을 적는다
function SignTracker({ rooms, signsRef }: { rooms: Room[]; signsRef: RefObject<(HTMLParagraphElement | null)[]> }) {
  const pointRef = useRef(new THREE.Vector3());
  useFrame(({ camera, size }) => {
    const point = pointRef.current;
    signsRef.current.forEach((sign, index) => {
      if (!sign) return;
      const room = rooms[index - 1]; // 0번은 회의실
      // 회의실 표지판은 앞쪽 바닥에 두어 상석에 앉은 사람을 가리지 않는다
      const { x, z } = room ? toXZ(room.angle, ROOM_INNER) : { x: 0, z: MEETING_RADIUS };
      point.set(x, room ? WALL_HEIGHT : 0.2, z).project(camera);
      sign.style.transform = `translate(${((point.x + 1) / 2) * size.width}px, ${((1 - point.y) / 2) * size.height}px) translate(-50%, -50%)`;
      sign.style.visibility = point.z < 1 ? "visible" : "hidden";
    });
  });
  return null;
}

// ───────────────────────── 장면 전체 ─────────────────────────

export type WorkspaceSceneProps = {
  members: WorkspaceMember[];
  selectedId: number | null;
  animate: boolean;
  onSelect: (id: number) => void;
  moves: WorkspaceMove[];
  onMove?: (move: Omit<WorkspaceMove, "id">) => void; // 주인만: 캐릭터를 끌어 옮긴 뒤 팀원에게 알린다
  onEnterLounge?: () => void; // 없으면 라운지로 가는 문을 그리지 않는다
};

export default function WorkspaceScene({ members, selectedId, animate, onSelect, moves, onMove, onEnterLounge }: WorkspaceSceneProps) {
  const canDrag = Boolean(onMove);
  const rooms = useMemo(() => makeRooms(members), [members]);
  const workers = useRef(new Map<number, Worker>());
  const tags = useRef(new Map<number, HTMLButtonElement>());
  const portalLabel = useRef<HTMLButtonElement>(null);
  const attendees = members.filter((member) => member.in_meeting).length;
  const meetingSign = attendees ? `회의실 · ${attendees}명 회의 중` : "회의실";
  const { grabRef, draggedRef, grab, select } = useDrag(onSelect);
  const signs = useRef<(HTMLParagraphElement | null)[]>([]);

  return (
    <div className="relative size-full">
      {/* 방이 한눈에 보이도록 라운지보다 높은 곳에서 내려다본다 (천장은 그리지 않음) */}
      <Canvas shadows="percentage" dpr={[1, 1.75]} camera={{ position: [0, 13, 14], fov: 46, near: 0.1, far: 120 }} gl={{ antialias: true }}>
        <color attach="background" args={["#020617"]} />
        <fog attach="fog" args={["#020617", 24, 50]} />
        <ambientLight intensity={0.55} color="#93c5fd" />
        <hemisphereLight args={["#1e3a8a", "#020617", 0.9]} />
        <spotLight
          position={[0, 14, 3]}
          angle={0.9}
          penumbra={0.7}
          intensity={330}
          distance={36}
          color="#bfdbfe"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[0, 6, 12]} intensity={1} color="#e0f2fe" />

        <CityAndWalls />
        <Floor />
        {onEnterLounge && <Portal angle={0.62} radius={12.6} color="#38bdf8" labelRef={portalLabel} onEnter={onEnterLounge} />}
        <MeetingRoom rooms={rooms} animate={animate} />
        {rooms.map((room) => (
          <PrivateRoom key={room.member.id} room={room} workersRef={workers} />
        ))}
        <Crew rooms={rooms} animate={animate} workersRef={workers} />
        {rooms.map(({ member }) => (
          <Character key={member.id} member={member} look={memberLook(member)} selected={member.id === selectedId} animate={animate} walkersRef={workers} onSelect={({ id }) => select(id)} onGrab={canDrag ? grab : undefined} />
        ))}
        <DragControl walkersRef={workers} grabRef={grabRef} draggedRef={draggedRef} area={WORKSPACE_AREA} onDrop={(id, drop) => onMove?.({ member_id: id, ...drop })} />
        {!canDrag && <MoveReplay moves={moves} workersRef={workers} />}
        <NameTags members={members} ownerId={members.find((member) => member.is_leader)?.id} walkersRef={workers} tagsRef={tags} />
        <SignTracker rooms={rooms} signsRef={signs} />

        {/* 라운지와 같은 시점 규칙: 회전 없이 휠 확대·축소만 */}
        <OrbitControls makeDefault enableRotate={false} enablePan={false} enableDamping dampingFactor={0.06} minDistance={9} maxDistance={20} target={[0, 0.4, 0.6]} />
      </Canvas>

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {[null, ...rooms].map((room, index) => (
          <p
            key={room?.member.id ?? "meeting"}
            ref={(element) => {
              signs.current[index] = element;
            }}
            className={SIGN}
            style={{ visibility: "hidden", borderColor: room?.color ?? "#7dd3fc", zIndex: 1001 }}
          >
            {room ? roomName(room) : meetingSign}
          </p>
        ))}
        {onEnterLounge && <PortalButton color="#38bdf8" label="라운지로 →" labelRef={portalLabel} onEnter={onEnterLounge} />}
        <NameButtons members={members.map((member) => ({ ...member, name: displayName(member) }))} selectedId={selectedId} colorOf={(member) => memberColor(member, members)} labelOf={memberStatus} badgeOf={memberRank} tagsRef={tags} onSelect={select} onGrab={canDrag ? grab : undefined} />
      </div>
    </div>
  );
}
