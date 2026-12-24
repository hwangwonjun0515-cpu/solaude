"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Hammer } from "lucide-react";

import { CloseButton, Panel } from "@/app/lounge/_components/hud";
import { LoadError, Loading, PersonList, RoomShell, useAnimate } from "@/app/lounge/_components/room-shell";
import { useAuthStore } from "@/stores/auth-store";
import { MeetingPanel } from "./meeting-panel";
import { useWorkspace } from "./use-workspace";
import { displayName, memberColor, memberRank, memberStatus } from "./workspace-data";

// 3D 장면은 브라우저에서만 그린다 (WebGL은 서버에서 만들 수 없음)
const WorkspaceScene = dynamic(() => import("./workspace-scene"), { ssr: false, loading: Loading });

// 작업장: 로그인한 팀원만 자기 방에 아바타로 나타나고, 가운데 회의실에서 실제로 대화한다
export function WorkspaceRoom() {
  const router = useRouter();
  // 라운지로 가는 문은 주인에게만 보인다
  const isOwner = useAuthStore((state) => state.isOwner);
  const { state, error, refresh, send } = useWorkspace();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [animate, setAnimate] = useAnimate();
  const members = state?.members ?? [];
  const selected = members.find((member) => member.id === selectedId);

  const people = (
    <PersonList
      items={members.map((member) => ({
        id: member.id,
        name: member.is_me ? `${displayName(member)} (나)` : displayName(member),
        label: memberStatus(member),
        color: memberColor(member, members),
        dimmed: !member.is_online,
      }))}
      selectedId={selectedId}
      onSelect={setSelectedId}
    />
  );

  return (
    <RoomShell
      title="Workspace"
      subtitle="우리 팀 작업장"
      icon={Hammer}
      links={[]}
      peopleLabel="Members"
      people={people}
      animate={animate}
      onAnimate={setAnimate}
      scene={
        state ? (
          <WorkspaceScene members={state.members} moves={state.moves} selectedId={selectedId} animate={animate} onSelect={setSelectedId} onMove={isOwner ? (move) => void send("/workspace/moves", move) : undefined} onEnterLounge={isOwner ? () => router.push("/lounge") : undefined} />
        ) : error ? (
          <LoadError message={error} onRetry={() => void refresh()} />
        ) : (
          <Loading />
        )
      }
      side={
        <Panel title="TEAM" delay={150} badge={<span className="tracking-normal text-slate-300">{members.filter((member) => member.is_online).length}명 접속</span>}>
          {people}
          {state && error && (
            <p role="alert" className="text-xs text-amber-200">
              {error}
            </p>
          )}
        </Panel>
      }
      detail={
        selected && (
          <Panel title={memberRank(selected).text} badge={<CloseButton onClose={() => setSelectedId(null)} />}>
            <p className="truncate font-semibold">{displayName(selected)}</p>
            <p className="flex items-baseline justify-between gap-2 text-xs text-slate-300">
              <span>
                {selected.team} {selected.is_leader ? "팀장" : "팀원"}
              </span>
              <span>{memberStatus(selected)}</span>
            </p>
          </Panel>
        )
      }
      bottom={
        state && (
          <MeetingPanel
            state={state}
            onMeeting={(joined, agentName) => send("/workspace/meeting", { joined, agent_name: agentName })}
            onMessage={(content) => send("/workspace/messages", { content })}
            onFile={(file) => send(`/workspace/files?filename=${encodeURIComponent(file.name)}`, file)}
          />
        )
      }
    />
  );
}
