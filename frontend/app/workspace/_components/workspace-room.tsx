"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Cctv, FileSpreadsheet, Hammer, Ship, Sofa } from "lucide-react";

import { Panel } from "@/app/lounge/_components/hud";
import { LoadError, Loading, PersonList, RoomShell, useAnimate } from "@/app/lounge/_components/room-shell";
import { useAuthStore } from "@/stores/auth-store";
import { MeetingPanel } from "./meeting-panel";
import { useWorkspace } from "./use-workspace";
import { memberColor, memberStatus } from "./workspace-data";

// 3D 장면은 브라우저에서만 그린다 (WebGL은 서버에서 만들 수 없음)
const WorkspaceScene = dynamic(() => import("./workspace-scene"), { ssr: false, loading: Loading });

const WORK_LINKS = [
  { href: "/feature", label: "피처작업", icon: FileSpreadsheet },
  { href: "/titanic", label: "타이타닉", icon: Ship },
  { href: "/seoul-cctv", label: "서울 CCTV", icon: Cctv },
];
// 라운지로 가는 메뉴와 문은 주인에게만 보인다
const OWNER_LINKS = [{ href: "/lounge", label: "라운지로", icon: Sofa }, ...WORK_LINKS];

// 작업장: 로그인한 팀원만 자기 방에 아바타로 나타나고, 가운데 회의실에서 실제로 대화한다
export function WorkspaceRoom() {
  const router = useRouter();
  const isOwner = useAuthStore((state) => state.isOwner);
  const { state, error, refresh, send } = useWorkspace();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [animate, setAnimate] = useAnimate();
  const members = state?.members ?? [];

  const people = (
    <PersonList
      items={members.map((member) => ({
        id: member.id,
        name: member.is_me ? `${member.name} (나)` : member.name,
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
      links={isOwner ? OWNER_LINKS : WORK_LINKS}
      peopleLabel="Members"
      people={people}
      animate={animate}
      onAnimate={setAnimate}
      scene={
        state ? (
          <WorkspaceScene members={state.members} selectedId={selectedId} animate={animate} onSelect={setSelectedId} onEnterLounge={isOwner ? () => router.push("/lounge") : undefined} />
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
      bottom={
        state && (
          <MeetingPanel
            state={state}
            onMeeting={(joined) => send("/workspace/meeting", { joined })}
            onMessage={(content) => send("/workspace/messages", { content })}
          />
        )
      }
    />
  );
}
