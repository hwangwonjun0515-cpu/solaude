"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Building2, House, Settings, Sofa, UsersRound, X } from "lucide-react";

import { cn } from "cn";

import { Panel, appear, glass, menuItemClass } from "@/app/admin/_components/office/office-hud";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import { teamColor, teamCounts, teamLabel, type LoungeMember } from "./lounge-data";

function Loading() {
  return <div className="flex size-full items-center justify-center text-sm text-sky-300/80 motion-safe:animate-pulse">라운지를 불러오는 중...</div>;
}

// 3D 장면은 브라우저에서만 그린다 (WebGL은 서버에서 만들 수 없음)
const LoungeScene = dynamic(() => import("./lounge-scene"), { ssr: false, loading: Loading });

type MenuKey = "home" | "members" | "settings";

const MENU: { key: MenuKey; label: string; icon: LucideIcon }[] = [
  { key: "home", label: "Home", icon: House },
  { key: "members", label: "Members", icon: UsersRound },
  { key: "settings", label: "Settings", icon: Settings },
];

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function Dot({ team }: { team: string | null }) {
  const color = teamColor(team);
  return <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}` }} aria-hidden />;
}

// 라운지: 사무실과 같은 공간·HUD에 주소록 회원들이 캐릭터로 돌아다닌다 (회원은 백엔드에서 받으므로 DB에 추가하면 캐릭터도 생김)
export function LoungeRoom() {
  const isAdmin = useAuthStore((state) => state.isAdmin);
  const [menu, setMenu] = useState<MenuKey>("home");
  const [members, setMembers] = useState<LoungeMember[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [animate, setAnimate] = useState(() => !prefersReducedMotion());

  useEffect(() => {
    api<LoungeMember[]>("/lounge/members").then(setMembers, (reason: unknown) =>
      setError(reason instanceof Error ? reason.message : "라운지 회원을 불러오지 못했습니다."),
    );
  }, [attempt]);

  const teams = teamCounts(members ?? []);
  const selected = members?.find((member) => member.id === selectedId) ?? null;
  const hud = "lg:pointer-events-auto lg:absolute";

  return (
    <div className="relative flex flex-1 flex-col gap-3 overflow-hidden rounded-2xl bg-[#020617] lg:block lg:h-[min(82vh,820px)] lg:min-h-[680px]">
      <div className="relative h-[460px] w-full lg:absolute lg:inset-0 lg:h-full">
        {members ? (
          <LoungeScene members={members} selectedId={selectedId} animate={animate} onSelect={(member) => setSelectedId(member.id)} />
        ) : error ? (
          <div role="alert" className="flex size-full flex-col items-center justify-center gap-3 text-sm text-slate-200">
            {error}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setError("");
                setAttempt((count) => count + 1);
              }}
            >
              다시 시도
            </Button>
          </div>
        ) : (
          <Loading />
        )}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(2,6,23,0.6),transparent_22%,transparent_80%,rgba(2,6,23,0.5)),linear-gradient(0deg,rgba(2,6,23,0.45),transparent_20%,transparent_85%,rgba(2,6,23,0.55))]"
        />
      </div>

      <header className={cn(appear, "pointer-events-none order-first px-4 pt-4 text-center lg:absolute lg:top-5 lg:left-1/2 lg:w-80 lg:-translate-x-1/2 lg:p-0")}>
        <p className="text-[10px] font-bold tracking-[0.35em] text-sky-300">SOLAUDE</p>
        <h1 className="text-4xl font-bold tracking-wide text-sky-100 [text-shadow:0_0_22px_rgba(56,189,248,0.95)]">Lounge</h1>
        <p className="mt-1 text-sm font-medium text-slate-100 [text-shadow:0_0_10px_rgba(56,189,248,0.8)]">함께 쉬고 이야기하는 공간</p>
      </header>

      <div className="grid gap-3 px-3 pb-3 sm:grid-cols-2 lg:pointer-events-none lg:absolute lg:inset-0 lg:block lg:p-0">
        <div className={cn(hud, "lg:top-4 lg:left-4 lg:w-44")}>
          <nav aria-label="라운지 메뉴" className={cn(glass, appear, "flex flex-col gap-1 p-3")}>
            <p className="mb-2 flex items-center gap-2 px-1 text-lg font-semibold tracking-wide [text-shadow:0_0_12px_rgba(56,189,248,0.8)]">
              <Sofa className="size-5 text-sky-300" aria-hidden />
              Lounge
            </p>
            {MENU.map(({ key, label, icon: Icon }) => (
              <button key={key} type="button" aria-current={menu === key ? "page" : undefined} onClick={() => setMenu(key)} className={menuItemClass(menu === key)}>
                <Icon className="size-4" aria-hidden />
                {label}
              </button>
            ))}
            {isAdmin && (
              <Link href="/admin" className={menuItemClass(false)}>
                <Building2 className="size-4" aria-hidden />
                사무실로
              </Link>
            )}
          </nav>
        </div>

        <div className={cn(hud, "lg:top-4 lg:left-52 lg:w-56")} key={menu}>
          {menu === "members" ? (
            <Panel title="MEMBERS">
              <ul className="flex max-h-80 flex-col gap-0.5 overflow-y-auto scheme-dark">
                {(members ?? []).map((member) => (
                  <li key={member.id}>
                    <button
                      type="button"
                      aria-pressed={member.id === selectedId}
                      onClick={() => setSelectedId(member.id)}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-lg border px-2 py-1.5 text-left text-xs hover:border-sky-300/40 hover:bg-sky-500/10 focus-visible:outline-2 focus-visible:outline-cyan-300",
                        member.id === selectedId ? "border-sky-300/70 bg-sky-500/25" : "border-transparent",
                      )}
                    >
                      <Dot team={member.team} />
                      <span className="flex-1 truncate font-semibold">{member.name}</span>
                      <span className="text-slate-400">{teamLabel(member)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : menu === "settings" ? (
            <Panel title="SETTINGS">
              <label className="flex items-center justify-between gap-3 text-xs text-slate-200">
                캐릭터 움직임
                <Switch checked={animate} onCheckedChange={setAnimate} />
              </label>
            </Panel>
          ) : null}
        </div>

        <div className={cn(hud, "lg:top-4 lg:right-4 lg:w-56")}>
          {selected ? (
            <Panel
              title="MEMBER"
              badge={
                <button type="button" aria-label="회원 정보 닫기" onClick={() => setSelectedId(null)} className="rounded p-0.5 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300">
                  <X className="size-4" />
                </button>
              }
            >
              <p className="text-lg font-semibold">{selected.name}</p>
              <p className="flex items-center gap-2 text-sm text-slate-300">
                <Dot team={selected.team} />
                {teamLabel(selected)}
              </p>
            </Panel>
          ) : (
            <Panel title="TEAMS" delay={150}>
              <ul className="flex flex-col gap-1.5 text-xs">
                {teams.map(({ team, count }) => (
                  <li key={team ?? ""} className="flex items-center gap-2">
                    <Dot team={team} />
                    <span className="flex-1 text-slate-300">{team ?? "팀 없음"}</span>
                    <span className="font-semibold tabular-nums">{count}명</span>
                  </li>
                ))}
              </ul>
              <p className="flex justify-between border-t border-sky-300/20 pt-2 text-xs text-slate-300">
                전체
                <span className="font-semibold text-white tabular-nums">{members?.length ?? 0}명</span>
              </p>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
