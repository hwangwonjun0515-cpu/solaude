"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useAuthStore } from "@/stores/auth-store";
import { WorkspaceRoom } from "./_components/workspace-room";

// 작업장 화면: 우리 팀(3팀)만 이용. 로그인하지 않았으면 /login, 다른 팀이면 홈(/)으로 보냄
export default function WorkspacePage() {
  const email = useAuthStore((state) => state.email);
  const isWorkspaceMember = useAuthStore((state) => state.isWorkspaceMember);
  const router = useRouter();
  useEffect(() => {
    if (!email) router.replace("/login");
    else if (!isWorkspaceMember) router.replace("/");
  }, [email, isWorkspaceMember, router]);

  return email && isWorkspaceMember ? <WorkspaceRoom /> : null;
}
