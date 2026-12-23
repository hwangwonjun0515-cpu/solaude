"use client";

import { use, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { LoginForm } from "@/components/login-form";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { LOGGED_OUT, useAuthStore } from "@/stores/auth-store";
import type { MeResponse } from "@/stores/auth-store";

// 로그인 화면: 이미 로그인했으면 주인은 라운지(/lounge), 우리 팀은 작업장(/workspace), 일반 회원은 홈(/)으로 보냄
export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  // 구글 로그인에 실패하면 백엔드가 /login?error=google 로 돌려보낸다
  const { error } = use(searchParams);
  const email = useAuthStore((state) => state.email);
  const isOwner = useAuthStore((state) => state.isOwner);
  const isWorkspaceMember = useAuthStore((state) => state.isWorkspaceMember);
  const setUser = useAuthStore((state) => state.setUser);
  const router = useRouter();
  useEffect(() => {
    if (email) router.replace(isOwner ? "/lounge" : isWorkspaceMember ? "/workspace" : "/");
  }, [email, isOwner, isWorkspaceMember, router]);

  // 우리 팀 여부는 /login 응답에 없어서, 로그인 직후 /me로 다시 받아 온다
  function loadUser() {
    api<MeResponse>("/me").then(setUser, () => setUser(LOGGED_OUT));
  }

  if (email) return null;
  return (
    <main className="flex flex-1 items-center justify-center">
      <div className="flex w-full max-w-sm flex-col gap-4">
        <Button asChild variant="link" className="self-start px-0">
          <Link href="/">← 메인으로</Link>
        </Button>
        <LoginForm
          onLogin={loadUser}
          initialError={error === "google" ? "Google 로그인에 실패했습니다. 다시 시도해 주세요." : ""}
        />
      </div>
    </main>
  );
}
