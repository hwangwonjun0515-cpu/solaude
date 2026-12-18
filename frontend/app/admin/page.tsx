"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { AgentOffice } from "./_components/agent-office";
import { useAuthStore } from "@/stores/auth-store";

// 관리자 화면(멀티 에이전트 사무실): 로그인하지 않았으면 /login으로 보냄
export default function AdminPage() {
  const email = useAuthStore((state) => state.email);
  const router = useRouter();
  useEffect(() => {
    if (!email) router.replace("/login");
  }, [email, router]);

  return email ? <AgentOffice /> : null;
}
