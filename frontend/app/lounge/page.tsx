"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useAuthStore } from "@/stores/auth-store";
import { LoungeRoom } from "./_components/lounge-room";

// 라운지 화면: 주인 계정만 이용. 로그인하지 않았으면 /login, 우리 팀이면 작업장(/workspace), 일반 회원이면 홈(/)으로 보냄
export default function LoungePage() {
  const email = useAuthStore((state) => state.email);
  const isOwner = useAuthStore((state) => state.isOwner);
  const isWorkspaceMember = useAuthStore((state) => state.isWorkspaceMember);
  const router = useRouter();
  useEffect(() => {
    if (!email) router.replace("/login");
    else if (!isOwner) router.replace(isWorkspaceMember ? "/workspace" : "/");
  }, [email, isOwner, isWorkspaceMember, router]);

  return email && isOwner ? <LoungeRoom /> : null;
}
