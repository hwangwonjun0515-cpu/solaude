"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { House, Settings, UsersRound } from "lucide-react";

import { cn } from "cn";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { CloseButton, Panel, appear, glass, menuItemClass } from "./hud";

export function Loading() {
  return <div className="flex size-full items-center justify-center text-sm text-sky-300/80 motion-safe:animate-pulse">공간을 불러오는 중...</div>;
}

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex size-full flex-col items-center justify-center gap-3 text-sm text-slate-200">
      {message}
      <Button variant="secondary" size="sm" onClick={onRetry}>
        다시 시도
      </Button>
    </div>
  );
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useAnimate() {
  return useState(() => !prefersReducedMotion());
}

type PersonItem = { id: number; name: string; label: string; color: string; dimmed?: boolean };

export function PersonList({ items, selectedId, onSelect }: { items: PersonItem[]; selectedId: number | null; onSelect: (id: number) => void }) {
  return (
    <ul className="flex max-h-80 flex-col gap-0.5 overflow-y-auto scheme-dark">
      {items.map(({ id, name, label, color, dimmed }) => (
        <li key={id}>
          <button
            type="button"
            aria-pressed={id === selectedId}
            onClick={() => onSelect(id)}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-lg border px-2 py-1.5 text-left text-xs hover:border-sky-300/40 hover:bg-sky-500/10 focus-visible:outline-2 focus-visible:outline-cyan-300",
              id === selectedId ? "border-sky-300/70 bg-sky-500/25" : "border-transparent",
              dimmed && "opacity-50",
            )}
          >
            <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: dimmed ? "#64748b" : color, boxShadow: dimmed ? undefined : `0 0 6px ${color}` }} aria-hidden />
            <span className="flex-1 truncate font-semibold">{name}</span>
            <span className="text-slate-400">{label}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

type MenuKey = "home" | "people" | "settings";

// 라운지·작업장 공통 틀: 3D 장면 위에 제목·메뉴·패널을 겹친다
export function RoomShell({
  title,
  subtitle,
  icon: TitleIcon,
  links,
  peopleLabel,
  people,
  scene,
  side,
  bottom,
  detail,
  animate,
  onAnimate,
}: {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  links: { href: string; label: string; icon: LucideIcon }[];
  peopleLabel: string;
  people: ReactNode; // 메뉴에서 사람 목록을 눌렀을 때
  scene: ReactNode;
  side?: ReactNode; // 오른쪽 위
  bottom?: ReactNode; // 오른쪽 아래
  detail?: ReactNode; // 왼쪽 아래: 고른 캐릭터 정보
  animate: boolean;
  onAnimate: (on: boolean) => void;
}) {
  const [menu, setMenu] = useState<MenuKey>("home");
  const items: { key: MenuKey; label: string; icon: LucideIcon }[] = [
    { key: "home", label: "Home", icon: House },
    { key: "people", label: peopleLabel, icon: UsersRound },
    { key: "settings", label: "Settings", icon: Settings },
  ];
  const closeButton = <CloseButton onClose={() => setMenu("home")} />;
  // 넓은 화면: 3D 위에 패널을 겹친다 / 좁은 화면: 3D 아래에 차례로 쌓는다
  const hud = "lg:pointer-events-auto lg:absolute";

  return (
    <div className="relative flex flex-1 flex-col gap-3 overflow-hidden rounded-2xl bg-[#020617] lg:block lg:h-[min(82vh,820px)] lg:min-h-[680px]">
      {/* isolate: 이름표·표지판이 메뉴와 제목 위로 올라오지 않게 함 */}
      <div className="relative isolate h-[460px] w-full lg:absolute lg:inset-0 lg:h-full">
        {scene}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(2,6,23,0.6),transparent_22%,transparent_80%,rgba(2,6,23,0.5)),linear-gradient(0deg,rgba(2,6,23,0.45),transparent_20%,transparent_85%,rgba(2,6,23,0.55))]"
        />
      </div>

      <header className={cn(appear, "pointer-events-none order-first px-4 pt-4 text-center lg:absolute lg:top-5 lg:left-1/2 lg:w-80 lg:-translate-x-1/2 lg:p-0")}>
        <p className="text-[10px] font-bold tracking-[0.35em] text-sky-300">SOLAUDE</p>
        <h1 className="text-4xl font-bold tracking-wide text-sky-100 [text-shadow:0_0_22px_rgba(56,189,248,0.95)]">{title}</h1>
        <p className="mt-1 text-sm font-medium text-slate-100 [text-shadow:0_0_10px_rgba(56,189,248,0.8)]">{subtitle}</p>
      </header>

      <div className="grid gap-3 px-3 pb-3 sm:grid-cols-2 lg:pointer-events-none lg:absolute lg:inset-0 lg:block lg:p-0">
        <div className={cn(hud, "lg:top-4 lg:left-4 lg:w-44")}>
          <nav aria-label={`${title} 메뉴`} className={cn(glass, appear, "flex flex-col gap-1 p-3")}>
            <p className="mb-2 flex items-center gap-2 px-1 text-lg font-semibold tracking-wide [text-shadow:0_0_12px_rgba(56,189,248,0.8)]">
              <TitleIcon className="size-5 text-sky-300" aria-hidden />
              {title}
            </p>
            {items.map(({ key, label, icon: Icon }) => (
              <button key={key} type="button" aria-current={menu === key ? "page" : undefined} onClick={() => setMenu(key)} className={menuItemClass(menu === key)}>
                <Icon className="size-4" aria-hidden />
                {label}
              </button>
            ))}
            {links.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} className={menuItemClass(false)}>
                <Icon className="size-4" aria-hidden />
                {label}
              </Link>
            ))}
          </nav>
        </div>

        <div className={cn(hud, "lg:top-4 lg:left-52 lg:w-56")} key={menu}>
          {menu === "people" ? (
            <Panel title={peopleLabel.toUpperCase()} badge={closeButton}>{people}</Panel>
          ) : menu === "settings" ? (
            <Panel title="SETTINGS" badge={closeButton}>
              <label className="flex items-center justify-between gap-3 text-xs text-slate-200">
                캐릭터 움직임
                <Switch checked={animate} onCheckedChange={onAnimate} />
              </label>
            </Panel>
          ) : null}
        </div>

        {side && <div className={cn(hud, "lg:top-4 lg:right-4 lg:w-56")}>{side}</div>}
        {bottom && <div className={cn(hud, "lg:right-4 lg:bottom-4 lg:w-72")}>{bottom}</div>}
        {detail && <div className={cn(hud, "lg:bottom-4 lg:left-4 lg:w-56")}>{detail}</div>}
      </div>
    </div>
  );
}
