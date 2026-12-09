"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { LoginForm } from "@/components/login-form";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/auth-store";

// 로그인 화면: 이미 로그인했으면 /admin으로 보냄 (관리자 권한 검사는 나중에 서버에서)
export default function LoginPage() {
  const email = useAuthStore((state) => state.email);
  const setEmail = useAuthStore((state) => state.setEmail);
  const router = useRouter();
  useEffect(() => {
    if (email) router.replace("/admin");
  }, [email, router]);

  if (email) return null;
  return (
    <main className="flex flex-1 items-center justify-center">
      <div className="flex w-full max-w-sm flex-col gap-4">
        <Button asChild variant="link" className="self-start px-0">
          <Link href="/">← 메인으로</Link>
        </Button>
        <LoginForm onLogin={setEmail} />
      </div>
    </main>
  );
}
