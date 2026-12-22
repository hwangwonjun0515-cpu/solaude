"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { MeshReflectorMaterial, OrbitControls, Sparkles } from "@react-three/drei";
import * as THREE from "three";

import { cn } from "cn";

import { STATUS_LABEL, type Agent, type ScreenKind } from "./office-data";

// ───────────────────────── 공통 도구 ─────────────────────────

// 매번 같은 결과가 나오는 난수 (도시 불빛·지구본 점이 새로고침해도 같은 모양)
function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

// 캔버스에 그림을 그려 3D 재질(texture)로 쓴다: 이미지 파일 없이 화면·야경을 만든다
function makeTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function useTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const texture = useMemo(() => makeTexture(width, height, draw), [width, height, draw]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

export const GLOW = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false } as const;

// ───────────────────────── 그림 (캔버스) ─────────────────────────

function drawCity(ctx: CanvasRenderingContext2D) {
  const width = 4096;
  const height = 1024;
  const random = seeded(7);
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#01030c");
  sky.addColorStop(0.55, "#0b1538");
  sky.addColorStop(0.85, "#2a1d5c");
  sky.addColorStop(1, "#130d2e");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // 먼 빌딩 → 가까운 빌딩 순서로 그린다
  for (const layer of [
    { count: 150, minH: 160, maxH: 420, color: "#0b1631", lit: 0.25, alpha: 0.6 },
    { count: 90, minH: 260, maxH: 760, color: "#060d20", lit: 0.42, alpha: 1 },
  ]) {
    ctx.globalAlpha = layer.alpha;
    for (let index = 0; index < layer.count; index++) {
      const w = 30 + random() * 70;
      const h = layer.minH + random() * (layer.maxH - layer.minH);
      const x = random() * width;
      const y = height - h;
      ctx.fillStyle = layer.color;
      ctx.fillRect(x, y, w, h);
      if (random() > 0.85) {
        ctx.fillRect(x + w / 2 - 3, y - 60, 6, 60); // 안테나
        ctx.fillStyle = "#f43f5e";
        ctx.fillRect(x + w / 2 - 3, y - 64, 6, 6);
      }
      for (let wy = y + 10; wy < height - 8; wy += 14) {
        for (let wx = x + 5; wx < x + w - 6; wx += 9) {
          if (random() < layer.lit) {
            ctx.fillStyle = random() > 0.3 ? "rgba(125,211,252,0.85)" : "rgba(251,191,36,0.7)";
            ctx.fillRect(wx, wy, 4, 6);
          }
        }
      }
    }
  }
  ctx.globalAlpha = 1;
  // 지평선 빛 번짐
  const haze = ctx.createLinearGradient(0, height * 0.7, 0, height);
  haze.addColorStop(0, "rgba(56,189,248,0)");
  haze.addColorStop(1, "rgba(56,189,248,0.18)");
  ctx.fillStyle = haze;
  ctx.fillRect(0, height * 0.7, width, height * 0.3);
}

function drawBeam(ctx: CanvasRenderingContext2D) {
  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, "#000");
  gradient.addColorStop(1, "#fff");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 4, 256);
}

function drawWallChart(ctx: CanvasRenderingContext2D) {
  const random = seeded(3);
  ctx.strokeStyle = "rgba(56,189,248,0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, 504, 312);
  ctx.fillStyle = "rgba(125,211,252,0.9)";
  ctx.font = "bold 28px sans-serif";
  ctx.fillText("DATA STREAM", 24, 46);
  for (let index = 0; index < 24; index++) {
    const h = 30 + random() * 150;
    ctx.fillStyle = `rgba(56,189,248,${0.35 + random() * 0.5})`;
    ctx.fillRect(24 + index * 20, 290 - h, 12, h);
  }
  ctx.beginPath();
  ctx.strokeStyle = "#a5f3fc";
  ctx.lineWidth = 3;
  for (let index = 0; index <= 24; index++) {
    const y = 120 + Math.sin(index * 0.7) * 30 + random() * 20;
    if (index === 0) ctx.moveTo(24, y);
    else ctx.lineTo(24 + index * 20, y);
  }
  ctx.stroke();
}

const SCREEN_DRAW: Record<ScreenKind, (ctx: CanvasRenderingContext2D) => void> = {
  radar: (ctx) => {
    ctx.strokeStyle = "#7dd3fc";
    ctx.lineWidth = 3;
    for (const r of [60, 38, 16]) {
      ctx.beginPath();
      ctx.arc(128, 80, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(128, 80);
    ctx.lineTo(175, 42);
    ctx.stroke();
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.arc(160, 56, 6, 0, Math.PI * 2);
    ctx.fill();
  },
  code: (ctx) => {
    [120, 170, 90, 200, 140, 60, 180, 110].forEach((w, index) => {
      ctx.fillStyle = index % 3 === 0 ? "#fdba74" : index % 3 === 1 ? "#7dd3fc" : "#c4b5fd";
      ctx.fillRect(20 + (index % 3) * 14, 16 + index * 17, w, 7);
    });
  },
  plan: (ctx) => {
    [
      [20, 80],
      [60, 100],
      [110, 70],
      [40, 150],
      [150, 80],
      [90, 120],
    ].forEach(([x, w], index) => {
      ctx.fillStyle = index % 2 ? "#fde68a" : "#7dd3fc";
      ctx.fillRect(x, 18 + index * 22, w, 12);
    });
  },
  chart: (ctx) => {
    [50, 80, 64, 110, 90, 128, 100].forEach((h, index) => {
      ctx.fillStyle = index % 2 ? "#86efac" : "#7dd3fc";
      ctx.fillRect(22 + index * 32, 146 - h, 20, h);
    });
  },
  mail: (ctx) => {
    for (let index = 0; index < 5; index++) {
      ctx.strokeStyle = "#67e8f9";
      ctx.lineWidth = 2;
      ctx.strokeRect(18, 12 + index * 28, 30, 20);
      ctx.beginPath();
      ctx.moveTo(18, 12 + index * 28);
      ctx.lineTo(33, 24 + index * 28);
      ctx.lineTo(48, 12 + index * 28);
      ctx.stroke();
      ctx.fillStyle = "#a5f3fc";
      ctx.fillRect(62, 16 + index * 28, 150 - index * 14, 6);
      ctx.fillStyle = "rgba(165,243,252,0.5)";
      ctx.fillRect(62, 26 + index * 28, 110, 4);
    }
  },
  shield: (ctx) => {
    ctx.strokeStyle = "#7dd3fc";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(128, 18);
    ctx.lineTo(178, 38);
    ctx.lineTo(178, 78);
    ctx.quadraticCurveTo(176, 122, 128, 144);
    ctx.quadraticCurveTo(80, 122, 78, 78);
    ctx.lineTo(78, 38);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(105, 80);
    ctx.lineTo(122, 98);
    ctx.lineTo(154, 60);
    ctx.stroke();
  },
};

const screenDrawers = Object.fromEntries(
  (Object.keys(SCREEN_DRAW) as ScreenKind[]).map((kind) => [
    kind,
    (ctx: CanvasRenderingContext2D) => {
      const background = ctx.createLinearGradient(0, 0, 0, 160);
      background.addColorStop(0, "#0b3a6e");
      background.addColorStop(1, "#04142b");
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, 256, 160);
      SCREEN_DRAW[kind](ctx);
    },
  ]),
) as Record<ScreenKind, (ctx: CanvasRenderingContext2D) => void>;

// ───────────────────────── 공간: 벽 · 천장 · 바닥 ─────────────────────────

export function CityAndWalls() {
  const city = useTexture(4096, 1024, drawCity);
  const chart = useTexture(512, 320, drawWallChart);
  const mullions = Array.from({ length: 22 }, (_, index) => -Math.PI * 0.95 + index * ((Math.PI * 1.9) / 21));

  return (
    <group>
      {/* 유리창 너머 야경: 방을 둘러싼 원통 안쪽에 그린다 */}
      <mesh position={[0, 5.2, 0]}>
        <cylinderGeometry args={[24, 24, 15, 96, 1, true, Math.PI * 0.55, Math.PI * 1.9]} />
        <meshBasicMaterial map={city} side={THREE.BackSide} toneMapped={false} fog={false} />
      </mesh>
      {/* 유리 + 창틀 */}
      <mesh position={[0, 4.4, 0]}>
        <cylinderGeometry args={[15, 15, 8.8, 96, 1, true, Math.PI * 0.55, Math.PI * 1.9]} />
        <meshPhysicalMaterial color="#7dd3fc" transparent opacity={0.06} roughness={0.05} metalness={0.2} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {mullions.map((angle) => (
        <mesh key={angle} position={[Math.sin(angle) * 15, 4.4, -Math.cos(angle) * 15]} rotation={[0, -angle, 0]} castShadow>
          <boxGeometry args={[0.16, 8.8, 0.2]} />
          <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.3} />
        </mesh>
      ))}
      {[0.15, 8.75].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[15, 0.12, 8, 160]} />
          <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.25} emissive="#0c4a6e" emissiveIntensity={0.6} />
        </mesh>
      ))}
      {/* 벽면 홀로그램 디스플레이 */}
      {[-0.62, 0.62].map((angle) => (
        <mesh key={angle} position={[Math.sin(angle) * 13.6, 5.4, -Math.cos(angle) * 13.6]} rotation={[0, -angle, 0]}>
          <planeGeometry args={[4.2, 2.6]} />
          <meshBasicMaterial map={chart} {...GLOW} opacity={0.75} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

export function Ceiling({ animate }: { animate: boolean }) {
  const led = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!animate || !led.current) return;
    (led.current.material as THREE.MeshBasicMaterial).opacity = 0.75 + Math.sin(clock.elapsedTime * 1.4) * 0.2;
  });
  const ribs = Array.from({ length: 16 }, (_, index) => (index / 16) * Math.PI * 2);

  return (
    <group position={[0, 9.2, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[16, 96]} />
        <meshStandardMaterial color="#050b19" metalness={0.9} roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
      {ribs.map((angle) => (
        <mesh key={angle} position={[Math.cos(angle) * 9, -0.12, Math.sin(angle) * 9]} rotation={[0, -angle, 0]}>
          <boxGeometry args={[10, 0.18, 0.18]} />
          <meshStandardMaterial color="#1e293b" metalness={0.95} roughness={0.25} />
        </mesh>
      ))}
      {[
        { radius: 12.5, y: -0.35, tube: 0.09, color: "#38bdf8", opacity: 0.55 },
        { radius: 8, y: -0.6, tube: 0.12, color: "#7dd3fc", opacity: 0.8 },
      ].map((ring) => (
        <mesh key={ring.radius} position={[0, ring.y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[ring.radius, ring.tube, 12, 180]} />
          <meshBasicMaterial color={ring.color} {...GLOW} opacity={ring.opacity} />
        </mesh>
      ))}
      {/* 가운데 원형 LED와 아래로 내려온 유리 원통 */}
      <mesh ref={led} position={[0, -0.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.6, 0.14, 16, 160]} />
        <meshBasicMaterial color="#bae6fd" {...GLOW} opacity={0.9} />
      </mesh>
      <mesh position={[0, -0.95, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[3.5, 96]} />
        <meshBasicMaterial color="#0ea5e9" {...GLOW} opacity={0.18} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, -1.9, 0]}>
        <cylinderGeometry args={[3.5, 2.9, 1.9, 96, 1, true]} />
        <meshBasicMaterial color="#38bdf8" {...GLOW} opacity={0.1} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, -2.85, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.9, 0.05, 8, 140]} />
        <meshBasicMaterial color="#7dd3fc" {...GLOW} opacity={0.8} />
      </mesh>
    </group>
  );
}

export function Floor() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[16, 96]} />
        <MeshReflectorMaterial
          blur={[300, 80]}
          resolution={512}
          mixBlur={1}
          mixStrength={18}
          roughness={0.85}
          depthScale={1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.3}
          color="#050b18"
          metalness={0.7}
          mirror={0.6}
        />
      </mesh>
      <gridHelper args={[32, 64, "#0e4f86", "#0a2846"]} position={[0, 0.01, 0]} />
      {[4.3, 5.6, 9.5].map((radius, index) => (
        <mesh key={radius} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[radius, radius + 0.04, 160]} />
          <meshBasicMaterial color="#38bdf8" {...GLOW} opacity={0.35 - index * 0.08} />
        </mesh>
      ))}
    </group>
  );
}

// ───────────────────────── 가운데: 받침대 · 빛기둥 · 지구본 ─────────────────────────

export function Platform({ animate }: { animate: boolean }) {
  const dashes = useRef<THREE.Group>(null);
  const top = useRef<THREE.Mesh>(null);
  const rising = useRef<(THREE.Mesh | null)[]>([]);
  const beamAlpha = useTexture(4, 256, drawBeam);

  useFrame(({ clock }, delta) => {
    if (!animate) return;
    if (dashes.current) dashes.current.rotation.y += delta * 0.15;
    if (top.current) (top.current.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(clock.elapsedTime * 2) * 0.15;
    rising.current.forEach((ring, index) => {
      if (!ring) return;
      const progress = (clock.elapsedTime * 0.25 + index / 3) % 1;
      ring.position.y = 0.9 + progress * 2.6;
      ring.scale.setScalar(1.6 - progress * 0.45);
      (ring.material as THREE.MeshBasicMaterial).opacity = (1 - progress) * 0.7;
    });
  });

  const layers = [
    { y: 0.14, radiusTop: 3.05, radiusBottom: 3.3, height: 0.28 },
    { y: 0.42, radiusTop: 2.35, radiusBottom: 2.6, height: 0.28 },
    { y: 0.66, radiusTop: 1.6, radiusBottom: 1.85, height: 0.2 },
  ];

  return (
    <group>
      {layers.map((layer) => (
        <group key={layer.y}>
          <mesh position={[0, layer.y, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[layer.radiusTop, layer.radiusBottom, layer.height, 96]} />
            <meshStandardMaterial color="#0b1730" metalness={0.92} roughness={0.22} emissive="#06244d" emissiveIntensity={0.6} />
          </mesh>
          <mesh position={[0, layer.y + layer.height / 2 + 0.005, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[layer.radiusTop - 0.03, 0.035, 8, 160]} />
            <meshBasicMaterial color="#7dd3fc" {...GLOW} opacity={0.95} />
          </mesh>
        </group>
      ))}
      <mesh ref={top} position={[0, 0.77, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.55, 96]} />
        <meshBasicMaterial color="#38bdf8" {...GLOW} opacity={0.6} />
      </mesh>
      {/* 바닥을 도는 점선 링 */}
      <group ref={dashes} position={[0, 0.03, 0]}>
        {Array.from({ length: 48 }, (_, index) => {
          const angle = (index / 48) * Math.PI * 2;
          return (
            <mesh key={index} position={[Math.cos(angle) * 3.75, 0, Math.sin(angle) * 3.75]} rotation={[-Math.PI / 2, 0, -angle]}>
              <planeGeometry args={[0.08, 0.3]} />
              <meshBasicMaterial color="#38bdf8" {...GLOW} opacity={0.8} />
            </mesh>
          );
        })}
      </group>
      {/* 받침대에서 지구본으로 올라가는 빛기둥 */}
      <mesh position={[0, 2.25, 0]}>
        <cylinderGeometry args={[1.15, 1.55, 2.9, 64, 1, true]} />
        <meshBasicMaterial color="#38bdf8" alphaMap={beamAlpha} {...GLOW} opacity={0.55} side={THREE.DoubleSide} />
      </mesh>
      {[0, 1, 2].map((index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            rising.current[index] = mesh;
          }}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <torusGeometry args={[1, 0.012, 6, 96]} />
          <meshBasicMaterial color="#bae6fd" {...GLOW} opacity={0.5} />
        </mesh>
      ))}
      <pointLight position={[0, 1.2, 0]} color="#0ea5e9" intensity={25} distance={10} />
    </group>
  );
}

// 대략적인 대륙 모양 (위도·경도 타원): 이 안에 들어오는 점만 지구본에 찍는다
const CONTINENTS: [number, number, number, number][] = [
  [50, -105, 18, 32],
  [20, -95, 10, 12],
  [-15, -60, 22, 15],
  [52, 15, 12, 25],
  [5, 20, 26, 18],
  [50, 90, 22, 50],
  [22, 78, 10, 10],
  [-25, 135, 10, 16],
  [70, -42, 9, 14],
];

function isLand(lat: number, lon: number) {
  return CONTINENTS.some(([la, lo, rla, rlo]) => {
    const dLon = ((lon - lo + 540) % 360) - 180;
    return ((lat - la) / rla) ** 2 + (dLon / rlo) ** 2 < 1;
  });
}

export function Globe({ animate }: { animate: boolean }) {
  const globe = useRef<THREE.Group>(null);
  const orbits = useRef<(THREE.Group | null)[]>([]);
  const radius = 1.55;

  const landDots = useMemo(() => {
    const random = seeded(19);
    const points: number[] = [];
    const total = 9000;
    for (let index = 0; index < total; index++) {
      const y = 1 - (index / (total - 1)) * 2;
      const ring = Math.sqrt(1 - y * y);
      const theta = index * Math.PI * (3 - Math.sqrt(5));
      const lat = (Math.asin(y) * 180) / Math.PI;
      const lon = ((((theta * 180) / Math.PI) % 360) + 360) % 360 - 180;
      if (isLand(lat, lon) && random() > 0.15) points.push(Math.cos(theta) * ring * radius, y * radius, Math.sin(theta) * ring * radius);
    }
    return new Float32Array(points);
  }, []);

  const orbitSpecs = [
    { radius: 2.25, tilt: [1.25, 0, 0.35], speed: 0.35 },
    { radius: 2.6, tilt: [1.45, 0, -0.5], speed: -0.22 },
    { radius: 2.0, tilt: [0.55, 0.4, 0.15], speed: 0.5 },
  ] as const;

  useFrame((_, delta) => {
    if (!animate) return;
    if (globe.current) globe.current.rotation.y += delta * 0.12;
    orbits.current.forEach((orbit, index) => {
      if (orbit) orbit.rotation.z += delta * orbitSpecs[index].speed;
    });
  });

  return (
    <group position={[0, 4.75, 0]}>
      <group ref={globe} rotation={[0.25, 0, 0.12]}>
        <mesh>
          <sphereGeometry args={[radius * 0.985, 64, 64]} />
          <meshStandardMaterial color="#082a66" emissive="#0b4cb0" emissiveIntensity={0.9} metalness={0.3} roughness={0.35} transparent opacity={0.9} />
        </mesh>
        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[landDots, 3]} />
          </bufferGeometry>
          <pointsMaterial size={0.035} color="#e0f2fe" sizeAttenuation {...GLOW} opacity={0.95} />
        </points>
        <mesh>
          <sphereGeometry args={[radius * 1.003, 24, 16]} />
          <meshBasicMaterial color="#7dd3fc" wireframe {...GLOW} opacity={0.18} />
        </mesh>
      </group>
      {/* 대기권 빛 */}
      <mesh scale={1.14}>
        <sphereGeometry args={[radius, 48, 48]} />
        <meshBasicMaterial color="#38bdf8" {...GLOW} opacity={0.12} side={THREE.BackSide} />
      </mesh>
      <mesh scale={1.35}>
        <sphereGeometry args={[radius, 32, 32]} />
        <meshBasicMaterial color="#0ea5e9" {...GLOW} opacity={0.05} side={THREE.BackSide} />
      </mesh>
      {orbitSpecs.map((orbit, index) => (
        <group key={orbit.radius} rotation={[...orbit.tilt]}>
          <group
            ref={(group) => {
              orbits.current[index] = group;
            }}
          >
            <mesh>
              <torusGeometry args={[orbit.radius, 0.012, 8, 220]} />
              <meshBasicMaterial color="#7dd3fc" {...GLOW} opacity={0.75} />
            </mesh>
            <mesh position={[orbit.radius, 0, 0]}>
              <sphereGeometry args={[0.06, 16, 16]} />
              <meshBasicMaterial color="#e0f2fe" toneMapped={false} />
            </mesh>
          </group>
        </group>
      ))}
      <Sparkles count={70} scale={[6, 4.5, 6]} size={2.2} speed={animate ? 0.3 : 0} color="#7dd3fc" />
      <pointLight color="#38bdf8" intensity={40} distance={12} />
    </group>
  );
}

// ───────────────────────── 에이전트 자리 ─────────────────────────

// 바깥쪽부터 안쪽까지 반원 위에 놓는다 (참고 이미지처럼 가운데 지구본을 감싸는 배치)
const SEATS = [-74, -50, -25, 25, 50, 74].map((degree) => {
  const angle = (degree * Math.PI) / 180;
  return { position: [Math.sin(angle) * 7.6, 0, -Math.cos(angle) * 5.2 + 0.4] as const, rotation: -angle * 0.4 };
});

function Monitor({ kind, x, turn, animate, seed }: { kind: ScreenKind; x: number; turn: number; animate: boolean; seed: number }) {
  const screen = useRef<THREE.Mesh>(null);
  const texture = useTexture(256, 160, screenDrawers[kind]);
  useFrame(({ clock }) => {
    if (!animate || !screen.current) return;
    const time = clock.elapsedTime + seed * 1.7;
    // 은은한 밝기 변화 + 가끔 짧게 깜빡임
    const flicker = Math.sin(time * 23) > 0.985 ? 0.55 : 1;
    (screen.current.material as THREE.MeshBasicMaterial).opacity = (0.82 + Math.sin(time * 1.3) * 0.1) * flicker;
  });

  return (
    <group position={[x, 1.48, -0.22]} rotation={[-0.08, turn, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.88, 0.56, 0.04]} />
        <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh ref={screen} position={[0, 0, 0.022]}>
        <planeGeometry args={[0.82, 0.5]} />
        <meshBasicMaterial map={texture} transparent toneMapped={false} />
      </mesh>
      <mesh position={[0, -0.4, -0.02]}>
        <boxGeometry args={[0.05, 0.28, 0.05]} />
        <meshStandardMaterial color="#64748b" metalness={0.9} roughness={0.2} />
      </mesh>
    </group>
  );
}

// 임시 캐릭터: 나중에 진짜 캐릭터 모델로 바꿀 자리 (흰 몸통 + 검은 얼굴판 + 빛나는 눈)
function PlaceholderBot({ color, animate, seed }: { color: string; animate: boolean; seed: number }) {
  const bot = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!animate || !bot.current) return;
    bot.current.position.y = 1.02 + Math.sin(clock.elapsedTime * 1.6 + seed) * 0.025;
    bot.current.rotation.y = Math.sin(clock.elapsedTime * 0.5 + seed) * 0.25;
  });
  return (
    <group ref={bot} position={[0, 1.02, -0.6]}>
      <mesh castShadow position={[0, 0.05, 0]}>
        <capsuleGeometry args={[0.24, 0.32, 8, 24]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.35} roughness={0.25} />
      </mesh>
      <group position={[0, 0.66, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.27, 32, 32]} />
          <meshStandardMaterial color="#f1f5f9" metalness={0.3} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0, 0.12]} scale={[1, 0.72, 0.6]}>
          <sphereGeometry args={[0.24, 32, 32]} />
          <meshStandardMaterial color="#020617" metalness={0.6} roughness={0.15} />
        </mesh>
        {[-0.08, 0.08].map((x) => (
          <mesh key={x} position={[x, 0.01, 0.255]}>
            <sphereGeometry args={[0.035, 16, 16]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Station({
  agent,
  seat,
  index,
  animate,
  selected,
  onSelect,
}: {
  agent: Agent;
  seat: (typeof SEATS)[number];
  index: number;
  animate: boolean;
  selected: boolean;
  onSelect: (agent: Agent) => void;
}) {
  const lamp = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!animate) return;
    const time = clock.elapsedTime + index;
    if (lamp.current) (lamp.current.material as THREE.MeshBasicMaterial).opacity = agent.status === "working" ? 0.45 + Math.abs(Math.sin(time * 3)) * 0.55 : 0.9;
    if (halo.current) (halo.current.material as THREE.MeshBasicMaterial).opacity = (selected ? 0.75 : 0.32) + Math.sin(time * 2) * 0.1;
  });
  const lampColor = lampColorOf(agent.status);

  return (
    <group
      position={[...seat.position]}
      rotation={[0, seat.rotation, 0]}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(agent);
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
    >
      <PlaceholderBot color={agent.color} animate={animate} seed={index} />
      {/* 책상 */}
      <mesh position={[0, 0.98, 0.05]} castShadow receiveShadow>
        <boxGeometry args={[2.5, 0.08, 1.05]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.55} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0.5, 0.52]} castShadow>
        <boxGeometry args={[2.3, 0.88, 0.08]} />
        <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.3} />
      </mesh>
      {[-1.05, 1.05].map((x) => (
        <mesh key={x} position={[x, 0.48, 0.05]} castShadow>
          <boxGeometry args={[0.38, 0.94, 0.98]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.5} roughness={0.25} />
        </mesh>
      ))}
      {[-0.82, 0.82].map((x) => (
        <mesh key={x} position={[x, 0.5, 0.57]}>
          <boxGeometry args={[0.04, 0.7, 0.02]} />
          <meshBasicMaterial color={agent.color} toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, 0.9, 0.575]}>
        <boxGeometry args={[2.3, 0.025, 0.02]} />
        <meshBasicMaterial color="#7dd3fc" toneMapped={false} />
      </mesh>
      <Monitor kind={agent.screen} x={-0.72} turn={0.28} animate={animate} seed={index * 2} />
      <Monitor kind={index % 2 ? "chart" : "radar"} x={0.72} turn={-0.28} animate={animate} seed={index * 2 + 1} />
      {/* 상태 표시등 */}
      <mesh ref={lamp} position={[1.08, 1.06, 0.42]}>
        <sphereGeometry args={[0.05, 16, 16]} />
        <meshBasicMaterial color={lampColor} transparent toneMapped={false} />
      </mesh>
      {/* 바닥 빛 고리 */}
      <mesh ref={halo} position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.45, 1.55, 96]} />
        <meshBasicMaterial color={agent.color} {...GLOW} opacity={0.35} />
      </mesh>
      <pointLight position={[0, 1.6, 0.6]} color={agent.color} intensity={4} distance={3.5} />
    </group>
  );
}

// ───────────────────────── 떠 있는 이름표 ─────────────────────────

function lampColorOf(status: Agent["status"]) {
  return status === "working" ? "#38bdf8" : status === "online" ? "#4ade80" : "#facc15";
}

// 홀로그램 이름표: 누르면 상세 정보 (href가 있는 에이전트는 그 관리 페이지로)
function AgentLabel({ agent, selected, onSelect }: { agent: Agent; selected: boolean; onSelect: (agent: Agent) => void }) {
  const Icon = agent.icon;
  const lampColor = lampColorOf(agent.status);
  return (
    <button
      type="button"
      onClick={() => onSelect(agent)}
      aria-label={agent.href ? `${agent.name}: 관리 페이지로 이동` : `${agent.name} 상세 정보 보기`}
      className={cn(
        // 폭을 글자에 맞춰(w-max) 어떤 이름·작업도 잘리지 않게 한다
        "flex w-max flex-col gap-2 rounded-xl border bg-gradient-to-br from-sky-500/25 via-slate-900/80 to-slate-950/85 px-3.5 py-2.5 text-left whitespace-nowrap text-slate-100 shadow-[0_0_24px_rgba(56,189,248,0.35)] backdrop-blur-md transition hover:brightness-125 focus-visible:outline-2 focus-visible:outline-cyan-300",
        selected ? "border-cyan-200" : "border-sky-300/60",
      )}
      style={{ boxShadow: selected ? `0 0 30px ${agent.color}` : undefined }}
    >
      <span className="flex items-center gap-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-sky-500/15" style={{ borderColor: agent.color, color: agent.color }}>
          <Icon className="size-5" aria-hidden />
        </span>
        <span className="flex flex-col gap-0.5">
          <span className="flex items-center gap-2.5">
            <span className="text-[15px] leading-tight font-semibold">{agent.name}</span>
            <span className="flex items-center gap-1 text-[10px] font-bold tracking-wider" style={{ color: lampColor }}>
              <span className="size-1.5 rounded-full motion-safe:animate-pulse" style={{ backgroundColor: lampColor }} aria-hidden />
              {STATUS_LABEL[agent.status]}
            </span>
          </span>
          <span className="text-xs text-slate-300">{agent.task}</span>
        </span>
      </span>
      <span className="h-1.5 overflow-hidden rounded-full bg-slate-700">
        <span className="block h-full rounded-full" style={{ width: `${agent.progress}%`, backgroundColor: agent.color, boxShadow: `0 0 8px ${agent.color}` }} />
      </span>
    </button>
  );
}

const LABEL_HEIGHT = 2.8;

type PlacedLabel = { x: number; y: number; width: number; height: number };

// 매 프레임 3D 위치(책상 위)를 화면 좌표로 바꿔 이름표 DOM을 옮긴다. 멀면 작게, 카메라 뒤면 숨김.
// 이름표끼리 겹치면 카메라에서 먼 쪽을 위로 올려 서로 가리지 않게 한다 (가까운 것부터 자리를 잡음)
function LabelTracker({ count, labelsRef }: { count: number; labelsRef: RefObject<(HTMLDivElement | null)[]> }) {
  const pointRef = useRef(new THREE.Vector3());
  useFrame(({ camera, size }) => {
    const point = pointRef.current;
    const items = [];
    for (let index = 0; index < count; index++) {
      const element = labelsRef.current[index];
      if (!element) continue;
      const seat = SEATS[index % SEATS.length];
      point.set(seat.position[0], LABEL_HEIGHT, seat.position[2]);
      const distance = camera.position.distanceTo(point);
      point.project(camera);
      items.push({
        element,
        distance,
        visible: point.z < 1,
        x: ((point.x + 1) / 2) * size.width,
        y: ((1 - point.y) / 2) * size.height,
        scale: Math.min(1.05, Math.max(0.6, (size.width / 1150) * (14 / distance))),
      });
    }

    const placed: PlacedLabel[] = [];
    items.sort((a, b) => a.distance - b.distance);
    for (const item of items) {
      const width = item.element.offsetWidth * item.scale + 8;
      const height = item.element.offsetHeight * item.scale + 6;
      let y = item.y;
      for (let tries = 0; tries < count; tries++) {
        const hit = placed.find((other) => Math.abs(other.x - item.x) < (other.width + width) / 2 && Math.abs(other.y - y) < (other.height + height) / 2);
        if (!hit) break;
        y = hit.y - (hit.height + height) / 2;
      }
      if (item.visible) placed.push({ x: item.x, y, width, height });
      item.element.style.transform = `translate(${item.x}px, ${y}px) translate(-50%, -50%) scale(${item.scale})`;
      item.element.style.visibility = item.visible ? "visible" : "hidden";
      item.element.style.zIndex = String(Math.round(1000 - item.distance * 10));
    }
  });
  return null;
}

// ───────────────────────── 장면 전체 ─────────────────────────

export type OfficeSceneProps = {
  agents: Agent[];
  selectedId: string | null;
  animate: boolean;
  onSelect: (agent: Agent) => void;
};

export default function OfficeScene({ agents, selectedId, animate, onSelect }: OfficeSceneProps) {
  const labels = useRef<(HTMLDivElement | null)[]>([]);

  return (
    <div className="relative size-full">
      <Canvas shadows="percentage" dpr={[1, 1.75]} camera={{ position: [0, 4.9, 18.5], fov: 44, near: 0.1, far: 120 }} gl={{ antialias: true }}>
        <color attach="background" args={["#020617"]} />
        <fog attach="fog" args={["#020617", 24, 50]} />
        <ambientLight intensity={0.35} color="#93c5fd" />
        <hemisphereLight args={["#1e3a8a", "#020617", 0.8]} />
        <spotLight
          position={[0, 8.6, 3]}
          angle={0.95}
          penumbra={0.7}
          intensity={140}
          distance={30}
          color="#bfdbfe"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[0, 6, 12]} intensity={0.9} color="#e0f2fe" />

        <CityAndWalls />
        <Ceiling animate={animate} />
        <Floor />
        <Platform animate={animate} />
        <Globe animate={animate} />
        {agents.map((agent, index) => (
          <Station
            key={agent.id}
            agent={agent}
            seat={SEATS[index % SEATS.length]}
            index={index}
            animate={animate}
            selected={agent.id === selectedId}
            onSelect={onSelect}
          />
        ))}
        <LabelTracker count={agents.length} labelsRef={labels} />

        {/* 시점은 정면으로 고정(회전 없음), 휠 확대·축소만 허용 */}
        <OrbitControls makeDefault enableRotate={false} enablePan={false} enableDamping dampingFactor={0.06} minDistance={9} maxDistance={24} target={[0, 2.9, 0]} />
      </Canvas>

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {agents.map((agent, index) => (
          <div
            key={agent.id}
            ref={(element) => {
              labels.current[index] = element;
            }}
            className="pointer-events-auto absolute top-0 left-0 will-change-transform"
            style={{ visibility: "hidden" }}
          >
            <AgentLabel agent={agent} selected={agent.id === selectedId} onSelect={onSelect} />
          </div>
        ))}
      </div>
    </div>
  );
}
