"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MeshReflectorMaterial, Sparkles } from "@react-three/drei";
import * as THREE from "three";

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
