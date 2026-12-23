"use client";

import { useEffect, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

import type { Pose } from "./robot";

// 마우스로 캐릭터를 들어 옮긴다: 들기 → 놓기 → (높으면) 떨어져 넘어지기 → 일어나기. 라운지와 작업장이 함께 쓴다

const DRAG_START = 5; // 이만큼(px) 움직여야 끌기로 본다. 그보다 짧으면 클릭
const DRAG_EASE = 4; // 작을수록 마우스를 더 느긋하게 따라온다
const DRAG_SPEED = 5; // 1초에 움직이는 최대 거리
const MAX_LIFT = 5;
const GRAB_HEIGHT = 2.35; // 이름표까지 잡을 수 있는 높이
const FALL_HEIGHT = 0.6; // 이보다 높은 곳에서 놓으면 떨어져 넘어진다
const GRAVITY = 9;
const DOWN_SECONDS = 1.8;
const RISE_SECONDS = 1.1;

// 끌기가 끝날 때까지 캐릭터에 붙는 상태. x·z·y는 따라갈 자리, replay는 다른 사람이 옮긴 것을 다시 보여 주는 중(도착하면 저절로 놓는다)
export type Drag = { phase: "held" | "settle" | "fall" | "down" | "rise"; x: number; z: number; y: number; velocity: number; until: number; replay?: boolean };

type Spot = { x: number; z: number };

// 방마다 다른 규칙. 상수로 만들어 넘긴다
export type DragArea<P extends Pose> = {
  carry: number; // 들고 다니는 기본 높이
  settle: (x: number, z: number, front: boolean) => Spot; // 마우스 자리에서 가장 가까운, 설 수 있는 자리
  keep: (x: number, z: number) => Spot; // 옮겨 가는 도중에 들어가면 안 되는 곳을 피한다
  land: (walker: P, time: number) => void; // 다시 일어선 뒤
};

export type Grab = (id: number, event: PointerEvent) => void;

function release(drag: Drag, height: number) {
  drag.phase = height > FALL_HEIGHT ? "fall" : "settle";
  drag.y = 0;
}

// 장면에서 쓰는 손잡이. select는 끌기 직후의 클릭을 무시한다
export function useDrag(onSelect: (id: number) => void) {
  const grabRef = useRef<Grab | null>(null);
  const draggedRef = useRef(false);
  const grab: Grab = (id, event) => grabRef.current?.(id, event);
  const select = (id: number) => {
    if (!draggedRef.current) onSelect(id);
  };
  return { grabRef, draggedRef, grab, select };
}

export function DragControl<P extends Pose>({
  walkersRef,
  grabRef,
  draggedRef,
  area,
  onDrop,
}: {
  walkersRef: RefObject<Map<number, P>>;
  grabRef: RefObject<Grab | null>;
  draggedRef: RefObject<boolean>;
  area: DragArea<P>;
  onDrop?: (id: number, drop: { x: number; z: number; height: number }) => void;
}) {
  const get = useThree((state) => state.get);
  const onDropRef = useRef(onDrop);
  useEffect(() => {
    onDropRef.current = onDrop;
  }, [onDrop]);

  useFrame(({ clock }, delta) => {
    const time = clock.elapsedTime;
    const seconds = Math.min(delta, 0.05);
    // 남은 거리에 비례해 다가가되 최대 속도를 넘지 않는다
    const step = (gap: number) => {
      const limit = DRAG_SPEED * seconds;
      return THREE.MathUtils.clamp(gap * (1 - Math.exp(-DRAG_EASE * seconds)), -limit, limit);
    };
    for (const walker of walkersRef.current.values()) {
      const { drag } = walker;
      if (!drag) continue;
      const lift = walker.y ?? 0;
      if (drag.phase === "held" || drag.phase === "settle") {
        const next = area.keep(walker.x + step(drag.x - walker.x), walker.z + step(drag.z - walker.z));
        walker.x = next.x;
        walker.z = next.z;
        walker.y = lift + step(drag.y - lift);
        walker.mode = "held";
        if (drag.replay && drag.phase === "held" && Math.hypot(drag.x - walker.x, drag.z - walker.z, drag.y - walker.y) < 0.1) release(drag, drag.y);
        if (drag.phase === "settle" && Math.hypot(drag.x - walker.x, drag.z - walker.z, lift) < 0.04) finish(walker, time);
      } else if (drag.phase === "fall") {
        walker.mode = "fall";
        walker.heading = Math.PI / 2.4; // 옆으로 돌아 넘어져야 화면에서 누운 것이 보인다
        drag.velocity += GRAVITY * seconds;
        walker.y = Math.max(0, lift - drag.velocity * seconds);
        if (walker.y === 0) {
          drag.phase = "down";
          drag.until = time + DOWN_SECONDS;
        }
      } else if (drag.phase === "down") {
        walker.mode = "fallen";
        if (time > drag.until) {
          drag.phase = "rise";
          drag.until = time + RISE_SECONDS;
        }
      } else {
        walker.mode = "rise";
        if (time > drag.until) finish(walker, time);
      }
    }

    function finish(walker: P, now: number) {
      walker.drag = undefined;
      walker.y = 0;
      area.land(walker, now);
    }
  });

  useEffect(() => {
    const raycaster = new THREE.Raycaster();
    let held: { id: number; walker: P; startX: number; startY: number; offsetX: number; height: number } | null = null;

    function rayTo(event: PointerEvent) {
      const { gl, camera } = get();
      const canvas = gl.domElement.getBoundingClientRect();
      raycaster.setFromCamera(new THREE.Vector2(((event.clientX - canvas.left) / canvas.width) * 2 - 1, 1 - ((event.clientY - canvas.top) / canvas.height) * 2), camera);
      return raycaster.ray;
    }
    // 화면을 마주 보는 세로 면(z = depth)에서 마우스가 가리키는 점
    function pointAtDepth(ray: THREE.Ray, depth: number) {
      return ray.at((depth - ray.origin.z) / ray.direction.z, new THREE.Vector3());
    }

    function move(event: PointerEvent) {
      if (!held) return;
      if (!draggedRef.current && Math.hypot(event.clientX - held.startX, event.clientY - held.startY) < DRAG_START) return;
      draggedRef.current = true;
      const { walker, offsetX, height } = held;
      const ray = rayTo(event);
      // 잡은 높이의 수평면에서 앞뒤 위치를 정한다. 마우스가 지평선 위면 아주 먼 뒤쪽
      const level = height + area.carry;
      const wantedZ = ray.direction.y < 0 ? Math.max(-100, ray.origin.z + (ray.direction.z * (level - ray.origin.y)) / ray.direction.y) : -100;
      const front = (walker.drag ?? walker).z >= 0;
      // 앞뒤 위치에 따라 마우스 아래의 좌우 위치가 달라지므로 몇 번 맞춘다
      let spot: Spot = { x: walker.x, z: Math.max(wantedZ, -12) };
      for (let pass = 0; pass < 3; pass++) spot = area.settle(pointAtDepth(ray, spot.z).x - offsetX, wantedZ, front);
      const y = THREE.MathUtils.clamp(pointAtDepth(ray, spot.z).y - height, area.carry, MAX_LIFT);
      walker.heading = 0;
      walker.drag = { ...spot, y, phase: "held", velocity: 0, until: 0 };
    }

    function drop() {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", drop);
      const drag = held?.walker.drag;
      if (held && drag?.phase === "held") {
        const { id, walker } = held;
        const height = walker.y ?? 0;
        release(drag, height);
        // 떨어지면 지금 자리, 살짝 내려놓으면 가던 자리가 마지막 자리다
        const { x, z } = height > FALL_HEIGHT ? walker : drag;
        onDropRef.current?.(id, { x, z, height });
      }
      held = null;
      // 바로 뒤에 오는 click이 끌기를 선택으로 착각하지 않게 한 박자 늦게 끈다
      setTimeout(() => {
        draggedRef.current = false;
      });
    }

    grabRef.current = (id, event) => {
      const walker = walkersRef.current.get(id);
      if (event.button !== 0 || !walker) return;
      const point = pointAtDepth(rayTo(event), walker.z);
      const height = THREE.MathUtils.clamp(point.y - (walker.y ?? 0), 0, GRAB_HEIGHT);
      held = { id, walker, startX: event.clientX, startY: event.clientY, offsetX: point.x - walker.x, height };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", drop);
      window.addEventListener("pointercancel", drop);
    };
    return () => {
      grabRef.current = null;
      drop();
    };
  }, [get, walkersRef, grabRef, draggedRef, area]);
  return null;
}
