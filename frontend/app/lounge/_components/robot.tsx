"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import * as THREE from "three";

import type { Drag } from "./drag";
import type { Avatar } from "./lounge-data";
import { gearSymbol, type RobotKind, type RobotLook } from "./robot-look";
import { ELBOW_Y, HEAD_Y, HIP, hologramTexture, KNEE_Y, ownerRegalia, robotGeometry, robotMaterials, SHOULDER } from "./robot-parts";
import { GLOW } from "./space";

// focus(서서 홀로그램으로 작업)는 라운지, work·meet(의자에 앉기)는 작업장에서만 쓴다
// held(들림) → fall(떨어짐) → fallen(넘어짐) → rise(일어남)는 마우스로 끌 때
export type Mode = "walk" | "rest" | "dance" | "wave" | "chat" | "focus" | "held" | "fall" | "fallen" | "rise" | "work" | "meet";

// 캐릭터를 그리는 데 필요한 값: 움직임을 계산하는 쪽(라운지·작업장 장면)이 매 프레임 채운다
export type Pose = {
  x: number;
  z: number;
  y?: number; // 공중에 들린 높이
  heading: number; // 바라보는 방향
  mode: Mode;
  speed: number;
  hidden?: boolean; // 자리에 없어 그리지 않음
  drag?: Drag; // 마우스로 끄는 중. 있는 동안은 DragControl이 위치와 자세를 정한다
};

const SCALE: Record<RobotKind, number> = { owner: 1.14, admin: 1.04, agent: 1 };
const SEAT_DROP = -0.17; // 의자에 앉을 때 몸이 내려가는 높이
const SIDES = [0, 1] as const;

type Pair = [number, number]; // [왼쪽, 오른쪽]

// 지금 행동의 자세. 팔·무릎이 앞으로 가는 쪽이 음수, 무릎이 굽는 쪽이 양수
function poseOf(mode: Mode, time: number, speed: number) {
  const breath = Math.sin(time * 1.8);
  const pose = {
    lift: breath * 0.012,
    sway: 0,
    lean: 0,
    nod: breath * 0.03,
    look: Math.sin(time * 0.6) * 0.25,
    armX: [0.05, 0.05] as Pair,
    armZ: [-0.16, 0.16] as Pair,
    elbow: [-0.25, -0.25] as Pair,
    legX: [0, 0] as Pair,
    knee: [0, 0] as Pair,
  };
  if (mode === "walk") {
    const step = Math.sin(time * 8 * speed);
    pose.lift = Math.abs(step) * 0.035;
    pose.lean = 0.07;
    pose.look = 0;
    pose.armX = [-step * 0.6, step * 0.6];
    pose.elbow = [-0.55, -0.55];
    pose.legX = [step * 0.55, -step * 0.55];
    pose.knee = [0.15 + Math.max(0, step) * 0.8, 0.15 + Math.max(0, -step) * 0.8];
  } else if (mode === "dance") {
    const beat = Math.sin(time * 7);
    pose.lift = Math.abs(beat) * 0.12;
    pose.sway = beat * 0.14;
    pose.nod = beat * 0.12;
    pose.armZ = [-2.2 + beat * 0.5, 2.2 + beat * 0.5];
    pose.legX = [beat * 0.25, -beat * 0.25];
    pose.knee = [0.25, 0.25];
  } else if (mode === "wave") {
    pose.look = 0;
    pose.armZ = [-0.16, 2.5 + Math.sin(time * 9) * 0.3];
  } else if (mode === "chat") {
    pose.look = 0;
    pose.nod = Math.sin(time * 4.2) * 0.09;
    pose.sway = Math.sin(time * 2) * 0.03;
    pose.armX = [-0.4 - Math.sin(time * 3) * 0.25, -0.3 - Math.sin(time * 2.3) * 0.25];
    pose.elbow = [-1.1 - Math.sin(time * 3.4) * 0.35, -1.1 + Math.sin(time * 2.7) * 0.35];
  } else if (mode === "focus") {
    pose.look = Math.sin(time * 1.4) * 0.12;
    pose.nod = 0.06;
    pose.armX = [-0.55 + Math.sin(time * 5) * 0.08, -0.55 - Math.sin(time * 4.3) * 0.08];
    pose.elbow = [-1.05 + Math.sin(time * 9) * 0.12, -1.05 - Math.sin(time * 8) * 0.12];
  } else if (mode === "held") {
    const swing = Math.sin(time * 6);
    pose.lift = 0.3;
    pose.look = 0;
    pose.armZ = [-1.9 + swing * 0.15, 1.9 + swing * 0.15];
    pose.legX = [swing * 0.3, -swing * 0.3];
    pose.knee = [0.5, 0.5];
  } else if (mode === "fall") {
    const flail = Math.sin(time * 22);
    pose.look = 0;
    pose.lean = -0.55;
    pose.armZ = [-2.3 + flail * 0.5, 2.3 + flail * 0.5];
    pose.legX = [-0.5 + flail * 0.5, -0.5 - flail * 0.5];
    pose.knee = [0.7, 0.7];
  } else if (mode === "fallen") {
    // 등을 대고 눕는다
    pose.lift = 0.26;
    pose.lean = -Math.PI / 2;
    pose.look = Math.sin(time * 3) * 0.35;
    pose.armZ = [-1.25, 1.25];
    pose.elbow = [-0.1, -0.1];
    pose.legX = [-0.25, -0.05];
    pose.knee = [0.45, 0.1];
  } else if (mode === "work" || mode === "meet") {
    pose.lift = SEAT_DROP + breath * 0.006;
    pose.legX = [-1.5, -1.5];
    pose.knee = [1.5, 1.5];
    if (mode === "work") {
      pose.look = Math.sin(time * 0.9) * 0.1;
      pose.nod = 0.1;
      pose.armX = [-0.6, -0.6];
      pose.elbow = [-1 + Math.sin(time * 11) * 0.07, -1 - Math.sin(time * 11) * 0.07];
    } else {
      pose.nod = Math.sin(time * 3.6) * 0.07;
      pose.armX = [-0.5 - Math.sin(time * 1.7) * 0.2, -0.55];
      pose.elbow = [-1 - Math.sin(time * 2.6) * 0.35, -1];
    }
  }
  return pose;
}

// SOLAUDE 로봇: 몸·헬멧·관절은 모두 같고, OWNER·ADMIN·에이전트 역할에 따라 색과 장비만 다르다
export function Character({
  member,
  look,
  selected,
  animate,
  walkersRef,
  onSelect,
  onGrab,
}: {
  member: Avatar;
  look: RobotLook;
  selected: boolean;
  animate: boolean;
  walkersRef: RefObject<Map<number, Pose>>;
  onSelect: (member: Avatar) => void;
  onGrab?: (id: number, event: PointerEvent) => void; // 있으면 마우스로 끌어 옮길 수 있다
}) {
  const gl = useThree((state) => state.gl);
  const material = robotMaterials(gl);
  const shape = robotGeometry(look);
  const isOwner = look.kind === "owner";

  const root = useRef<THREE.Group>(null);
  const air = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const core = useRef<THREE.Group>(null);
  const arms = useRef<(THREE.Group | null)[]>([]);
  const elbows = useRef<(THREE.Group | null)[]>([]);
  const legs = useRef<(THREE.Group | null)[]>([]);
  const knees = useRef<(THREE.Group | null)[]>([]);
  const crown = useRef<THREE.Group>(null);
  const cape = useRef<THREE.Mesh>(null);
  const hologram = useRef<THREE.Group>(null);

  useFrame(({ clock }, delta) => {
    const walker = walkersRef.current.get(member.id);
    if (!root.current || !air.current || !body.current || !head.current) return;
    root.current.visible = Boolean(walker && !walker.hidden);
    if (!walker || walker.hidden) return;
    root.current.position.set(walker.x, 0, walker.z);
    air.current.position.y = (walker.y ?? 0) / SCALE[look.kind]; // 받침대는 바닥에 남아 내려올 자리를 보여 준다

    // 가까운 쪽으로 부드럽게 돌아본다
    const turn = walker.heading - root.current.rotation.y;
    root.current.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (animate ? Math.min(1, delta * 7) : 1);

    // 움직임을 끄면 시간을 멈춰 지금 행동의 자세만 보여 준다
    const time = (animate ? clock.elapsedTime : 0) + member.id * 1.3;
    const pose = poseOf(walker.mode, time, walker.speed);
    const ease = animate ? Math.min(1, delta * (walker.mode === "rise" ? 4 : 12)) : 1;
    const to = (now: number, goal: number) => THREE.MathUtils.lerp(now, goal, ease);

    body.current.position.y = to(body.current.position.y, pose.lift);
    body.current.rotation.x = to(body.current.rotation.x, pose.lean);
    body.current.rotation.z = to(body.current.rotation.z, pose.sway);
    head.current.rotation.x = to(head.current.rotation.x, pose.nod);
    head.current.rotation.y = to(head.current.rotation.y, pose.look);
    for (const side of SIDES) {
      const arm = arms.current[side];
      const elbow = elbows.current[side];
      const leg = legs.current[side];
      const knee = knees.current[side];
      if (arm) {
        arm.rotation.x = to(arm.rotation.x, pose.armX[side]);
        arm.rotation.z = to(arm.rotation.z, pose.armZ[side]);
      }
      if (elbow) elbow.rotation.x = to(elbow.rotation.x, pose.elbow[side]);
      if (leg) leg.rotation.x = to(leg.rotation.x, pose.legX[side]);
      if (knee) knee.rotation.x = to(knee.rotation.x, pose.knee[side]);
    }

    // 말할 때는 에너지 코어가 더 빠르게 뛴다
    const talking = walker.mode === "chat" || walker.mode === "meet";
    core.current?.scale.setScalar(1 + Math.sin(time * (talking ? 9 : 2.6)) * (talking ? 0.16 : 0.08));
    // OWNER: 왕관이 천천히 떠서 돌고 망토가 흔들린다
    if (crown.current) {
      crown.current.position.y = 0.225 + Math.sin(time * 1.5) * 0.012;
      crown.current.rotation.y = time * 0.35;
    }
    if (cape.current) cape.current.rotation.x = to(cape.current.rotation.x, (walker.mode === "walk" ? 0.42 : 0.06) + Math.sin(time * 2.2) * 0.05);
    // 작업할 때는 홀로그램을 두 손 앞으로 가져온다
    if (hologram.current) {
      const front = walker.mode === "focus";
      const spot = hologram.current.position;
      spot.set(to(spot.x, front ? 0 : 0.5), to(spot.y, (front ? 1.1 : 1.2) + Math.sin(time * 1.6) * 0.025), to(spot.z, front ? 0.55 : 0.12));
    }
  });

  return (
    <group
      ref={root}
      scale={SCALE[look.kind]}
      dispose={null} // 모양과 재질은 여러 로봇이 함께 쓴다
      onClick={(event) => {
        event.stopPropagation();
        document.body.style.cursor = ""; // 다른 화면으로 이동해도 손가락 모양이 남지 않게
        onSelect(member);
      }}
      onPointerDown={(event) => {
        if (!onGrab) return;
        event.stopPropagation();
        onGrab(member.id, event.nativeEvent);
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
    >
      <group ref={air}>
        <group ref={body}>
          <mesh castShadow geometry={shape.torso} material={material.armor} />
          <mesh geometry={shape.torsoGlow} material={material.glow} />
          <EnergyCore look={look} coreRef={core} halo={material.halo} />

          {SIDES.map((side) => {
            const sign = side ? 1 : -1;
            return (
              <group key={side}>
                <group
                  position={[SHOULDER.x * sign, SHOULDER.y, 0]}
                  ref={(group) => {
                    arms.current[side] = group;
                  }}
                >
                  <mesh castShadow geometry={shape.arms[side]} material={material.armor} />
                  <group
                    position={[0, ELBOW_Y, 0]}
                    ref={(group) => {
                      elbows.current[side] = group;
                    }}
                  >
                    <mesh castShadow geometry={shape.forearm} material={material.armor} />
                    <mesh geometry={shape.forearmGlow} material={material.glow} />
                  </group>
                </group>
                <group
                  position={[HIP.x * sign, HIP.y, 0]}
                  ref={(group) => {
                    legs.current[side] = group;
                  }}
                >
                  <mesh castShadow geometry={shape.thigh} material={material.armor} />
                  <group
                    position={[0, KNEE_Y, 0]}
                    ref={(group) => {
                      knees.current[side] = group;
                    }}
                  >
                    <mesh castShadow geometry={shape.shin} material={material.armor} />
                  </group>
                </group>
              </group>
            );
          })}

          <group ref={head} position={[0, HEAD_Y, 0]}>
            <mesh castShadow geometry={shape.head} material={material.armor} />
            <mesh position={[0, 0.005, 0.09]} scale={[1.02, 0.78, 0.72]} material={material.visor}>
              <sphereGeometry args={[0.202, 64, 40]} />
            </mesh>
            <mesh geometry={shape.headGlow} material={material.glow} />
            {isOwner && (
              <group ref={crown} position={[0, 0.225, 0]}>
                <mesh castShadow geometry={ownerRegalia().crown} material={material.armor} />
                <mesh geometry={ownerRegalia().crownGems} material={material.glow} />
              </group>
            )}
          </group>

          {isOwner && <mesh ref={cape} castShadow position={[0, 1.09, -0.2]} geometry={ownerRegalia().cape} material={material.cape} />}
          {look.gear && (
            <group ref={hologram} position={[0.5, 1.2, 0.12]}>
              <Hologram symbol={gearSymbol(look.gear)} color={look.color} />
            </group>
          )}
        </group>
      </group>
      <Pedestal look={look} selected={selected} animate={animate} />
    </group>
  );
}

// 가슴 중앙의 에너지 코어. OWNER는 Solaude 코어(시안 보석 + 금빛)
function EnergyCore({ look, coreRef, halo }: { look: RobotLook; coreRef: RefObject<THREE.Group | null>; halo: THREE.Texture }) {
  const isOwner = look.kind === "owner";
  const color = isOwner ? "#22e6ff" : look.color;
  return (
    <group ref={coreRef} position={[0, 0.94, 0.16]}>
      <mesh scale={isOwner ? [1, 1.25, 0.6] : [1, 1, 0.5]}>
        {isOwner ? <octahedronGeometry args={[0.066]} /> : <sphereGeometry args={[0.055, 20, 14]} />}
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <sprite position={[0, 0, 0.05]} scale={isOwner ? 0.5 : 0.32}>
        <spriteMaterial map={halo} color={isOwner ? "#ffcf4a" : color} {...GLOW} opacity={0.75} />
      </sprite>
    </group>
  );
}

function Hologram({ symbol, color }: { symbol: string; color: string }) {
  const texture = useMemo(() => hologramTexture(symbol, color), [symbol, color]);
  useEffect(() => () => texture.dispose(), [texture]);
  // 앞뒤로 한 장씩: 뒤에서 봐도 글자가 뒤집히지 않는다
  return [0, Math.PI].map((turn) => (
    <mesh key={turn} rotation={[0, turn, 0]}>
      <planeGeometry args={[0.36, 0.25]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  ));
}

// 발밑 받침대: 에이전트는 고리 하나, ADMIN은 파란 이중 고리, OWNER는 금빛 원판 + 도는 고리 + 입자
function Pedestal({ look, selected, animate }: { look: RobotLook; selected: boolean; animate: boolean }) {
  const { kind, color } = look;
  const dial = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (animate && dial.current) dial.current.rotation.z += delta * 0.6;
  });
  return (
    <group position={[0, 0.035, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.4, selected ? 0.54 : 0.44, 48]} />
        <meshBasicMaterial color={color} {...GLOW} opacity={selected ? 0.95 : 0.55} />
      </mesh>
      {kind !== "agent" && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.4, 48]} />
            <meshBasicMaterial color={color} {...GLOW} opacity={kind === "owner" ? 0.34 : 0.2} />
          </mesh>
          {/* 6칸으로 끊어진 고리 */}
          <mesh ref={dial} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.57, 0.62, 6, 1]} />
            <meshBasicMaterial color={color} {...GLOW} opacity={0.8} />
          </mesh>
        </>
      )}
      {kind === "owner" && (
        <>
          <mesh position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.62, 0.5, 0.44, 48, 1, true]} />
            <meshBasicMaterial color={color} {...GLOW} opacity={0.1} side={THREE.DoubleSide} />
          </mesh>
          <Sparkles count={26} scale={[1.3, 1.9, 1.3]} position={[0, 0.95, 0]} size={2.6} speed={animate ? 0.35 : 0} color="#ffd76a" opacity={0.85} />
        </>
      )}
    </group>
  );
}
