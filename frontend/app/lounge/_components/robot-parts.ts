import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import type { Gear, RobotLook } from "./robot-look";

// 로봇 한 대는 부품이 60개가 넘는다. 관절마다 부품을 하나로 합치고 색은 꼭짓점에 넣어,
// 여러 대가 한꺼번에 나와도 그리는 횟수가 늘지 않게 한다

// ───────────────────────── 치수 (발바닥 y = 0) ─────────────────────────

export const HIP = { x: 0.105, y: 0.6 };
export const KNEE_Y = -0.26;
export const SHOULDER = { x: 0.275, y: 1.05 };
export const ELBOW_Y = -0.21;
export const HEAD_Y = 1.37;

// ───────────────────────── 부품 합치기 ─────────────────────────

type Vec = [number, number, number];
type Part = { shape: THREE.BufferGeometry; color: string; at?: Vec; turn?: Vec; size?: Vec };

function merge(parts: Part[]) {
  const shapes = parts.map(({ shape, color, at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1] }) => {
    const flat = shape.index ? shape.toNonIndexed() : shape;
    flat.deleteAttribute("uv");
    flat.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...size)));
    const { r, g, b } = new THREE.Color(color);
    const colors = new Float32Array(flat.getAttribute("position").count * 3);
    for (let index = 0; index < colors.length; index += 3) colors.set([r, g, b], index);
    flat.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return flat;
  });
  return mergeGeometries(shapes);
}

const box = (width: number, height: number, depth: number, radius = 0.025) => new RoundedBoxGeometry(width, height, depth, 2, radius);
const ball = (radius: number) => new THREE.SphereGeometry(radius, 24, 16);
const tube = (top: number, bottom: number, height: number, sides = 20) => new THREE.CylinderGeometry(top, bottom, height, sides);
const ring = (radius: number, thickness: number, arc = Math.PI * 2) => new THREE.TorusGeometry(radius, thickness, 8, 32, arc);
const capsule = (radius: number, length: number) => new THREE.CapsuleGeometry(radius, length, 4, 12);
const gem = (radius: number) => new THREE.OctahedronGeometry(radius);

const both = (make: (side: -1 | 1) => Part[]) => [...make(-1), ...make(1)];

// ───────────────────────── 색 ─────────────────────────

const EYE = "#22e6ff";
const JOINT = "#1b2433";

function paletteOf({ kind, color }: RobotLook) {
  if (kind === "owner") return { armor: "#fbfaf5", plate: "#e3a21a", trim: "#f2b631", glow: "#ffcf4a" };
  if (kind === "admin") return { armor: "#8393ac", plate: "#17357f", trim: "#2453c9", glow: "#4f9bff" };
  return { armor: "#e9eef5", plate: "#3c4a60", trim: color, glow: color };
}

// ───────────────────────── 역할별 장비 ─────────────────────────

// solid = 금속, glow = 빛나는 부분. 몸통(torso)과 머리(head)에 붙는다
function gearParts(gear: Gear | null, color: string): Record<"torso" | "torsoGlow" | "head" | "headGlow", Part[]> {
  const parts = { torso: [] as Part[], torsoGlow: [] as Part[], head: [] as Part[], headGlow: [] as Part[] };
  const earphones = () => {
    parts.head.push({ shape: ring(0.25, 0.022, Math.PI), color: JOINT }, ...both((side) => [{ shape: tube(0.095, 0.095, 0.07), color, at: [side * 0.25, 0, 0], turn: [0, 0, Math.PI / 2] }]));
  };
  switch (gear) {
    case "game": // 헤드셋 + 가슴의 게임 패드
      earphones();
      parts.head.push({ shape: capsule(0.012, 0.16), color: JOINT, at: [-0.2, -0.1, 0.12], turn: [1.1, 0, 0] });
      parts.headGlow.push({ shape: ball(0.022), color, at: [-0.2, -0.14, 0.2] });
      parts.torso.push({ shape: box(0.24, 0.08, 0.05, 0.02), color: JOINT, at: [0, 0.79, 0.15] }, ...both((side) => [{ shape: ball(0.05), color, at: [side * 0.12, 0.78, 0.15], size: [1, 1.1, 0.6] }]));
      parts.torsoGlow.push(...both((side) => [{ shape: ball(0.014), color: "#ffffff", at: [side * 0.06, 0.8, 0.178] }]));
      break;
    case "persona": // 머리 뒤 천체 고리와 별
      parts.head.push({ shape: ring(0.36, 0.014), color, at: [0, 0.06, -0.16] });
      for (let index = 0; index < 8; index++) {
        const angle = (index / 8) * Math.PI * 2;
        parts.headGlow.push({ shape: gem(index % 2 ? 0.026 : 0.045), color: index % 2 ? "#ffffff" : color, at: [Math.sin(angle) * 0.36, 0.06 + Math.cos(angle) * 0.36, -0.16] });
      }
      break;
    case "mail": // 등 뒤 접시 안테나 + 통신 마이크
      parts.torso.push(
        { shape: tube(0.014, 0.014, 0.42), color: JOINT, at: [-0.16, 1.24, -0.2] },
        { shape: tube(0.17, 0.04, 0.08), color: "#e9eef5", at: [-0.25, 1.5, -0.2], turn: [1.2, 0, 0.35] },
        { shape: ring(0.17, 0.014), color, at: [-0.262, 1.513, -0.163], turn: [-0.37, -0.12, 0] },
      );
      parts.torsoGlow.push({ shape: ball(0.03), color, at: [-0.28, 1.54, -0.09] });
      parts.head.push({ shape: capsule(0.012, 0.16), color: JOINT, at: [0.2, -0.1, 0.12], turn: [1.1, 0, 0] });
      parts.headGlow.push({ shape: ball(0.022), color, at: [0.2, -0.14, 0.2] });
      break;
    case "design": // 등에 멘 큰 스타일러스 + 어깨의 색상 칩
      parts.torso.push(
        { shape: tube(0.035, 0.035, 0.62), color, at: [0, 1.08, -0.25], turn: [0, 0, 0.7] },
        { shape: tube(0.036, 0.004, 0.11), color: "#f8fafc", at: [0.235, 0.8, -0.25], turn: [0, 0, 0.7] },
        { shape: tube(0.037, 0.037, 0.05), color: "#f8fafc", at: [-0.17, 1.28, -0.25], turn: [0, 0, 0.7] },
      );
      parts.torsoGlow.push(...["#f472b6", "#facc15", "#38bdf8", "#4ade80"].map((chip, index): Part => ({ shape: ball(0.024), color: chip, at: [-0.09 + index * 0.06, 0.79, 0.105] })));
      break;
    case "blueprint": // 등 뒤 삼각자 + 한쪽 눈 측정 렌즈
      parts.torso.push(
        { shape: box(0.5, 0.035, 0.03, 0.01), color, at: [0, 0.95, -0.25] },
        { shape: box(0.035, 0.5, 0.03, 0.01), color, at: [-0.235, 1.18, -0.25] },
        { shape: box(0.035, 0.68, 0.03, 0.01), color, at: [0, 1.18, -0.25], turn: [0, 0, 0.785] },
      );
      parts.head.push({ shape: ring(0.055, 0.014), color, at: [0.085, 0.015, 0.24] });
      break;
    case "database": // 등에 멘 원통 저장 장치
      for (const [index, y] of [0.84, 0.97, 1.1].entries()) {
        parts.torso.push({ shape: tube(0.15, 0.15, 0.1), color: index === 1 ? color : "#cbd5e1", at: [0, y, -0.27] });
        parts.torsoGlow.push({ shape: tube(0.153, 0.153, 0.014), color, at: [0, y + 0.058, -0.27] });
      }
      break;
    case "terminal": // 등 뒤 안테나 두 개
      parts.torso.push(...both((side) => [{ shape: tube(0.012, 0.016, 0.46), color: "#cbd5e1", at: [side * 0.13, 1.28, -0.21], turn: [0, 0, -side * 0.16] }]));
      parts.torsoGlow.push(...both((side) => [{ shape: ball(0.032), color, at: [side * 0.167, 1.52, -0.21] }]));
      break;
    case "modules": // 등 뒤 톱니바퀴
      parts.torso.push({ shape: ring(0.15, 0.035), color, at: [0, 1.0, -0.26] });
      for (let index = 0; index < 8; index++) {
        const angle = (index / 8) * Math.PI * 2;
        parts.torso.push({ shape: box(0.06, 0.07, 0.06, 0.01), color, at: [Math.sin(angle) * 0.2, 1.0 + Math.cos(angle) * 0.2, -0.26], turn: [0, 0, -angle] });
      }
      parts.torsoGlow.push({ shape: ball(0.05), color, at: [0, 1.0, -0.26] });
      break;
    case "code": // 회로 무늬 + 이마의 코드 바이저
      for (const [index, y] of [0.86, 0.91, 0.96].entries()) {
        parts.torsoGlow.push(...both((side) => [{ shape: box(0.07 - index * 0.012, 0.01, 0.01, 0.004), color, at: [side * 0.155, y, 0.135] }]));
      }
      parts.head.push({ shape: box(0.36, 0.06, 0.1, 0.02), color: JOINT, at: [0, 0.15, 0.15], turn: [-0.35, 0, 0] });
      parts.headGlow.push({ shape: box(0.28, 0.018, 0.01, 0.004), color, at: [0, 0.157, 0.205], turn: [-0.35, 0, 0] });
      break;
  }
  return parts;
}

// ───────────────────────── 몸 전체 ─────────────────────────

function build(look: RobotLook) {
  const { kind, gear, color } = look;
  const { armor, plate, trim, glow } = paletteOf(look);
  // OWNER는 망토가 있어 등에 장비를 메지 않고 홀로그램만 띄운다
  const extra = gearParts(kind === "agent" ? gear : null, color);

  const torso: Part[] = [
    { shape: box(0.27, 0.12, 0.2, 0.04), color: JOINT, at: [0, 0.62, 0] },
    { shape: box(0.13, 0.13, 0.05), color: plate, at: [0, 0.62, 0.1] },
    { shape: tube(0.1, 0.11, 0.12), color: JOINT, at: [0, 0.72, 0] },
    { shape: box(0.25, 0.11, 0.2, 0.04), color: armor, at: [0, 0.79, 0] },
    { shape: box(0.43, 0.26, 0.28, 0.09), color: armor, at: [0, 0.96, 0] },
    ...both((side) => [
      { shape: box(0.15, 0.13, 0.05), color: plate, at: [side * 0.115, 1.0, 0.13], turn: [-0.12, side * 0.22, side * 0.1] },
      { shape: box(0.05, 0.1, 0.18), color: trim, at: [side * 0.15, 0.64, 0] },
    ]),
    { shape: ring(0.072, 0.02), color: trim, at: [0, 0.94, 0.15] },
    { shape: ring(0.105, 0.028), color: trim, at: [0, 1.1, 0], turn: [Math.PI / 2, 0, 0] },
    { shape: tube(0.06, 0.07, 0.12), color: JOINT, at: [0, 1.14, 0] },
    { shape: box(0.26, 0.2, 0.09, 0.03), color: JOINT, at: [0, 0.98, -0.16] },
    ...extra.torso,
  ];
  const torsoGlow: Part[] = [
    { shape: box(0.2, 0.014, 0.01, 0.004), color: glow, at: [0, 0.745, 0.1] },
    ...both((side) => [{ shape: box(0.012, 0.13, 0.012, 0.004), color: glow, at: [side * 0.21, 0.94, 0.05] }]),
    ...extra.torsoGlow,
  ];

  const head: Part[] = [
    { shape: new THREE.SphereGeometry(0.225, 48, 32), color: armor, size: [1, 0.97, 1] },
    { shape: box(0.26, 0.1, 0.2, 0.04), color: plate, at: [0, -0.15, 0.06] },
    { shape: box(0.06, 0.05, 0.34), color: trim, at: [0, 0.205, -0.02] },
    ...both((side) => [{ shape: tube(0.075, 0.075, 0.06), color: trim, at: [side * 0.215, 0, 0], turn: [0, 0, Math.PI / 2] }]),
    ...extra.head,
  ];
  const headGlow: Part[] = [
    ...both((side) => [
      { shape: ball(0.036), color: EYE, at: [side * 0.08, 0.015, 0.222], size: [1.3, 0.8, 0.4] },
      { shape: tube(0.04, 0.04, 0.064), color: glow, at: [side * 0.216, 0, 0], turn: [0, 0, Math.PI / 2] },
    ]),
    ...extra.headGlow,
  ];

  const arm = (side: -1 | 1) => {
    const parts: Part[] = [
      { shape: ball(0.115), color: armor, at: [side * 0.03, 0.02, 0], size: [1, 0.85, 1.1] },
      { shape: ring(0.1, 0.016), color: trim, at: [side * 0.03, -0.02, 0], turn: [Math.PI / 2, 0, 0], size: [1, 1.1, 1] },
      { shape: capsule(0.045, 0.12), color: JOINT, at: [0, -0.12, 0] },
      { shape: ball(0.056), color: plate, at: [0, ELBOW_Y, 0] },
    ];
    // OWNER: 금색 어깨 깃 / ADMIN: 방패 모양 어깨 엠블럼
    if (kind === "owner") parts.push(...[-0.05, 0.03].map((z): Part => ({ shape: new THREE.ConeGeometry(0.035, 0.17, 6), color: trim, at: [side * 0.09, 0.12, z], turn: [0, 0, -side * 0.6] })));
    if (kind === "admin") {
      parts.push({ shape: tube(0.095, 0.095, 0.03, 6), color: plate, at: [side * 0.13, 0.03, 0], turn: [0, 0, Math.PI / 2] }, { shape: tube(0.06, 0.06, 0.04, 6), color: "#e8f0ff", at: [side * 0.135, 0.03, 0], turn: [0, 0, Math.PI / 2] });
    }
    return merge(parts);
  };

  return {
    torso: merge(torso),
    torsoGlow: merge(torsoGlow),
    head: merge(head),
    headGlow: merge(headGlow),
    arms: [arm(-1), arm(1)],
    forearm: merge([
      { shape: box(0.12, 0.17, 0.13, 0.035), color: armor, at: [0, -0.1, 0] },
      { shape: tube(0.05, 0.05, 0.03), color: trim, at: [0, -0.195, 0] },
      { shape: ball(0.052), color: JOINT, at: [0, -0.235, 0.005], size: [0.9, 1.1, 1] },
    ]),
    forearmGlow: merge([{ shape: box(0.018, 0.1, 0.01, 0.004), color: glow, at: [0, -0.1, 0.066] }]),
    thigh: merge([
      { shape: ball(0.07), color: JOINT },
      { shape: capsule(0.07, 0.1), color: armor, at: [0, -0.12, 0] },
      { shape: ball(0.058), color: JOINT, at: [0, KNEE_Y, 0] },
      { shape: ball(0.05), color: trim, at: [0, KNEE_Y, 0.035], size: [1, 1.1, 0.6] },
    ]),
    shin: merge([
      { shape: box(0.125, 0.2, 0.135, 0.04), color: armor, at: [0, -0.135, 0] },
      { shape: box(0.07, 0.14, 0.03, 0.012), color: plate, at: [0, -0.13, 0.065] },
      { shape: box(0.145, 0.085, 0.25, 0.03), color: plate, at: [0, -0.293, 0.035] },
      { shape: box(0.15, 0.022, 0.255, 0.008), color: trim, at: [0, -0.322, 0.035] },
    ]),
  };
}

export type RobotGeometry = ReturnType<typeof build>;

// 같은 겉모습은 한 번만 만들어 함께 쓴다
const built = new Map<string, RobotGeometry>();

export function robotGeometry(look: RobotLook): RobotGeometry {
  const key = `${look.kind}|${look.color}|${look.gear}`;
  let geometry = built.get(key);
  if (!geometry) {
    geometry = build(look);
    built.set(key, geometry);
  }
  return geometry;
}

// ───────────────────────── OWNER 전용: 왕관과 망토 ─────────────────────────

let regalia: { crown: THREE.BufferGeometry; crownGems: THREE.BufferGeometry; cape: THREE.BufferGeometry } | undefined;

export function ownerRegalia() {
  if (regalia) return regalia;
  const spikes = Array.from({ length: 7 }, (_, index) => (index / 7) * Math.PI * 2);
  const around = (angle: number, radius: number, y: number): Vec => [Math.sin(angle) * radius, y, Math.cos(angle) * radius];

  // 아래로 갈수록 넓어지고 뒤로 휘는 천
  const cape = new THREE.PlaneGeometry(1, 1, 10, 10);
  const position = cape.getAttribute("position");
  const colors = new Float32Array(position.count * 3);
  const red = new THREE.Color("#a3101f");
  const gold = new THREE.Color("#f2b631");
  for (let index = 0; index < position.count; index++) {
    const x = position.getX(index);
    const down = 0.5 - position.getY(index);
    position.setXYZ(index, x * (0.4 + down * 0.18), -down * 0.56, -Math.sin(down * 1.4) * 0.12 + Math.cos(x * Math.PI * 4) * 0.018 * down);
    const { r, g, b } = down > 0.95 || Math.abs(x) > 0.45 ? gold : red;
    colors.set([r, g, b], index * 3);
  }
  cape.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  cape.computeVertexNormals();

  regalia = {
    crown: merge([
      { shape: ring(0.15, 0.022), color: "#f2b631", turn: [Math.PI / 2, 0, 0] },
      { shape: ring(0.15, 0.014), color: "#ffe08a", at: [0, 0.045, 0], turn: [Math.PI / 2, 0, 0] },
      ...spikes.map((angle): Part => ({ shape: new THREE.ConeGeometry(0.036, 0.15, 4), color: "#f2b631", at: around(angle, 0.155, 0.1), turn: [0, angle, 0] })),
    ]),
    crownGems: merge(spikes.map((angle): Part => ({ shape: ball(0.018), color: "#22e6ff", at: around(angle, 0.158, 0.185) }))),
    cape,
  };
  return regalia;
}

// ───────────────────────── 재질 ─────────────────────────

// 금속에 비칠 가상 스튜디오(조명판 몇 장). 방의 다른 물건에는 영향을 주지 않도록 로봇 재질에만 쓴다
function studioReflection(gl: THREE.WebGLRenderer) {
  const studio = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), new THREE.MeshBasicMaterial({ color: "#16233f", side: THREE.BackSide }));
  studio.add(room);
  const panels: [string, number, Vec, Vec][] = [
    ["#ffffff", 7, [0, 5.8, 0], [9, 0.1, 7]],
    ["#dbeafe", 4, [0, 2, 9.8], [10, 4, 0.1]],
    ["#38bdf8", 5, [-9.8, 1, 0], [0.1, 5, 6]],
    ["#8b5cf6", 3, [9.8, 1, 0], [0.1, 5, 6]],
  ];
  for (const [color, strength, at, size] of panels) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength) }));
    panel.position.set(...at);
    studio.add(panel);
  }
  const generator = new THREE.PMREMGenerator(gl);
  const { texture } = generator.fromScene(studio, 0.03);
  generator.dispose();
  studio.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    object.material.dispose();
  });
  return texture;
}

function canvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeMaterials(gl: THREE.WebGLRenderer) {
  const envMap = studioReflection(gl);
  return {
    armor: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.62, roughness: 0.27, envMap, envMapIntensity: 0.95 }),
    visor: new THREE.MeshPhysicalMaterial({ color: "#03050b", metalness: 0.3, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04, envMap, envMapIntensity: 0.8 }),
    cape: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, side: THREE.DoubleSide, envMap, envMapIntensity: 0.5 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    halo: canvasTexture(64, 64, (ctx) => {
      const light = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      light.addColorStop(0, "rgba(255,255,255,0.9)");
      light.addColorStop(0.35, "rgba(255,255,255,0.28)");
      light.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, 64, 64);
    }),
  };
}

const materials = new WeakMap<THREE.WebGLRenderer, ReturnType<typeof makeMaterials>>();

export function robotMaterials(gl: THREE.WebGLRenderer) {
  let made = materials.get(gl);
  if (!made) {
    made = makeMaterials(gl);
    materials.set(gl, made);
  }
  return made;
}

// 역할 기호가 떠 있는 홀로그램 화면
export function hologramTexture(symbol: string, color: string) {
  return canvasTexture(256, 176, (ctx) => {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.22;
    ctx.fillRect(4, 4, 248, 168);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = color;
    ctx.lineWidth = 7;
    ctx.strokeRect(5, 5, 246, 166);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 92px Consolas, 'Malgun Gothic', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(symbol, 128, 84, 216);
    ctx.fillStyle = color;
    ctx.fillRect(28, 146, 120, 7);
    ctx.fillRect(160, 146, 44, 7);
  });
}
