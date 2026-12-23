"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DoorOpen, ExternalLink, Hammer, Sofa } from "lucide-react";

import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { CloseButton, Panel } from "./hud";
import { agentColor, agentLabel, type LoungeAgent } from "./lounge-data";
import { LoadError, Loading, PersonList, RoomShell, useAnimate } from "./room-shell";

// 3D 장면은 브라우저에서만 그린다 (WebGL은 서버에서 만들 수 없음)
const LoungeScene = dynamic(() => import("./lounge-scene"), { ssr: false, loading: Loading });

const LINKS = [{ href: "/workspace", label: "작업장으로", icon: Hammer }];

// 라운지: 에이전트들이 돌아다닌다. 아바타를 누르면 오른쪽 위 창에서 회의장에 입장하거나 작업 화면을 연다
export function LoungeRoom() {
  const router = useRouter();
  const [agents, setAgents] = useState<LoungeAgent[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [entering, setEntering] = useState(false);
  const [enterError, setEnterError] = useState("");
  const [animate, setAnimate] = useAnimate();

  useEffect(() => {
    api<LoungeAgent[]>("/lounge/agents").then(setAgents, (reason: unknown) =>
      setError(reason instanceof Error ? reason.message : "라운지를 불러오지 못했습니다."),
    );
  }, [attempt]);

  const selected = agents?.find((agent) => agent.id === selectedId);

  function selectAgent(id: number | null) {
    setSelectedId(id);
    setEnterError("");
  }

  // 고른 아바타로 회의에 참가한 뒤 작업장으로 간다. 작업장에는 "내 이름(아바타)"로 보인다
  async function enterMeeting(agent: LoungeAgent) {
    setEntering(true);
    setEnterError("");
    try {
      await api("/workspace/meeting", { joined: true, agent_name: agent.name });
      router.push("/workspace");
    } catch (reason) {
      setEnterError(reason instanceof Error ? reason.message : "회의장에 들어가지 못했습니다.");
      setEntering(false);
    }
  }

  const people = <PersonList items={(agents ?? []).map((agent) => ({ id: agent.id, name: agent.name, label: agentLabel(agent), color: agentColor(agent) }))} selectedId={selectedId} onSelect={selectAgent} />;

  return (
    <RoomShell
      title="Lounge"
      subtitle="아바타를 눌러 회의장에 입장하세요"
      icon={Sofa}
      links={LINKS}
      peopleLabel="Agents"
      people={people}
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
        selected && (
          <Panel title="AVATAR" badge={<CloseButton onClose={() => selectAgent(null)} />}>
            <p className="flex items-baseline justify-between gap-2">
              <span className="truncate font-semibold">{selected.name}</span>
              <span className="shrink-0 text-xs text-slate-400">{agentLabel(selected)}</span>
            </p>
            {selected.role ? (
              <Button variant="secondary" size="sm" onClick={() => void enterMeeting(selected)} disabled={entering}>
                <DoorOpen aria-hidden />
                {entering ? "입장하는 중..." : "회의장 입장하기"}
              </Button>
            ) : (
              <p className="text-xs text-slate-300">역할을 정하면 회의장에 입장할 수 있습니다.</p>
            )}
            {selected.path && (
              <Button asChild variant="ghost" size="sm">
                <Link href={selected.path}>
                  <ExternalLink aria-hidden />
                  작업 화면 열기
                </Link>
              </Button>
            )}
            {enterError && (
              <p role="alert" className="text-xs text-amber-200">
                {enterError}
              </p>
            )}
          </Panel>
        )
      }
    />
  );
}
