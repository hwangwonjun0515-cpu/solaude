import { useCallback, useEffect, useState } from "react";

import { api } from "@/lib/api";
import type { WorkspaceState } from "./workspace-data";

const POLL_MS = 4000;

// 작업장 상태를 몇 초마다 다시 받아 온다 (다른 탭을 보는 동안은 쉰다)
export function useWorkspace() {
  const [state, setState] = useState<WorkspaceState | null>(null);
  const [error, setError] = useState("");

  const accept = useCallback((next: WorkspaceState) => {
    setError("");
    // 바뀐 것이 없으면 그대로 두어 3D 장면을 다시 만들지 않는다
    setState((now) => (JSON.stringify(now) === JSON.stringify(next) ? now : next));
  }, []);
  const fail = useCallback((reason: unknown) => setError(reason instanceof Error ? reason.message : "작업장에 연결하지 못했습니다."), []);
  const refresh = useCallback(() => api<WorkspaceState>("/workspace/state").then(accept, fail), [accept, fail]);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => {
      if (!document.hidden) void refresh();
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [refresh]);

  // 회의 참가·대화·파일·캐릭터 옮기기: 성공하면 true (응답이 곧 새 상태)
  const send = useCallback(
    (path: "/workspace/meeting" | "/workspace/messages" | "/workspace/moves" | `/workspace/files?${string}`, body: object) =>
      api<WorkspaceState>(path, body).then(
        (next) => {
          accept(next);
          return true;
        },
        (reason: unknown) => {
          fail(reason);
          return false;
        },
      ),
    [accept, fail],
  );

  return { state, error, refresh, send };
}
