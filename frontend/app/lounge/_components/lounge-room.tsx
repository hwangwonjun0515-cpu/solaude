"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Hammer, Sofa } from "lucide-react";

import { api } from "@/lib/api";
import { Panel } from "./hud";
import { agentColor, agentLabel, type LoungeAgent } from "./lounge-data";
import { LoadError, Loading, PersonList, RoomShell, useAnimate } from "./room-shell";

// 3D 장면은 브라우저에서만 그린다 (WebGL은 서버에서 만들 수 없음)
const LoungeScene = dynamic(() => import("./lounge-scene"), { ssr: false, loading: Loading });

const LINKS = [{ href: "/workspace", label: "작업장으로", icon: Hammer }];

// 라운지: 에이전트들이 돌아다닌다. 역할이 있는 에이전트를 누르면 그 작업 화면으로 이동한다
export function LoungeRoom() {
  const router = useRouter();
  const [agents, setAgents] = useState<LoungeAgent[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [animate, setAnimate] = useAnimate();

  useEffect(() => {
    api<LoungeAgent[]>("/lounge/agents").then(setAgents, (reason: unknown) =>
      setError(reason instanceof Error ? reason.message : "라운지를 불러오지 못했습니다."),
    );
  }, [attempt]);

  const assigned = (agents ?? []).filter((agent) => agent.role);
  const selected = agents?.find((agent) => agent.id === selectedId);

  function selectAgent(id: number) {
    const path = agents?.find((agent) => agent.id === id)?.path;
    if (path) router.push(path);
    else setSelectedId(id);
  }

  function list(items: LoungeAgent[]) {
    return <PersonList items={items.map((agent) => ({ id: agent.id, name: agent.name, label: agentLabel(agent), color: agentColor(agent) }))} selectedId={selectedId} onSelect={selectAgent} />;
  }

  return (
    <RoomShell
      title="Lounge"
      subtitle="에이전트를 누르면 맡은 작업으로 이동합니다"
      icon={Sofa}
      links={LINKS}
      peopleLabel="Agents"
      people={list(agents ?? [])}
      animate={animate}
      onAnimate={setAnimate}
      scene={
        agents ? (
          <LoungeScene members={agents} selectedId={selectedId} animate={animate} onSelect={selectAgent} onEnterWorkspace={() => router.push("/workspace")} />
        ) : error ? (
          <LoadError
            message={error}
            onRetry={() => {
              setError("");
              setAttempt((count) => count + 1);
            }}
          />
        ) : (
          <Loading />
        )
      }
      side={
        <Panel title="AGENTS" delay={150}>
          {list(assigned)}
          <p className="flex justify-between border-t border-sky-300/20 pt-2 text-xs text-slate-300">
            역할 미정
            <span className="font-semibold text-white tabular-nums">{(agents?.length ?? 0) - assigned.length}명</span>
          </p>
          {selected && <p className="text-xs text-slate-300">{selected.name}: {selected.role ? `${selected.role} 담당 · 작업 화면은 준비 중입니다.` : "아직 맡은 역할이 없습니다."}</p>}
        </Panel>
      }
    />
  );
}
