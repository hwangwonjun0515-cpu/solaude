"use client";

import { use, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { LoginForm } from "@/components/login-form";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import type { MeResponse } from "@/stores/auth-store";

// 로그인 화면: 이미 로그인했으면 관리자는 /admin, 관리자가 아니면 홈(/)으로 보냄
export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  // 구글 로그인에 실패하면 백엔드가 /login?error=google 로 돌려보낸다
  const { error } = use(searchParams);
  const email = useAuthStore((state) => state.email);
  const isAdmin = useAuthStore((state) => state.isAdmin);
  const setUser = useAuthStore((state) => state.setUser);
  const router = useRouter();
  useEffect(() => {
    if (email) router.replace(isAdmin ? "/admin" : "/");
  }, [email, isAdmin, router]);

  // 관리자 여부는 /login 응답에 없어서, 로그인 직후 /me로 다시 받아 온다
  function loadUser() {
    api<MeResponse>("/me").then((user) => setUser(user.email, user.is_admin), () => setUser(null, false));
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
