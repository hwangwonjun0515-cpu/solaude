"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";

import { SiteLayout } from "@/components/site-layout";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import type { MeResponse } from "@/stores/auth-store";

// 모든 화면을 감싸는 틀: 처음에 백엔드 /me로 로그인 상태를 확인한 뒤 공통 SiteLayout 안에 화면을 보여 줌
export function AppShell({ children }: { children: ReactNode }) {
  const email = useAuthStore((state) => state.email);
  const setUser = useAuthStore((state) => state.setUser);
  useEffect(() => {
    api<MeResponse>("/me").then((user) => setUser(user.email, user.is_admin), () => setUser(null, false));
  }, [setUser]);

  if (email === undefined) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-background p-6 font-sans">
        <p role="status">로그인 상태 확인 중…</p>
      </main>
    );
  }

  return <SiteLayout>{children}</SiteLayout>;
}
