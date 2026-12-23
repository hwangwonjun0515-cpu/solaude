"use client";

import { useEffect } from "react";
import { ArrowLeft, Gamepad2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/auth-store";
import { RoutineEditor } from "./_components/routine-editor";

// 게임 개발실: 라운지의 "게이머" 아바타에서 들어오는 곳. 주인만 이용 (API도 서버에서 주인이 아니면 403)
export default function GameLabPage() {
  const email = useAuthStore((state) => state.email);
  const isOwner = useAuthStore((state) => state.isOwner);
  const isWorkspaceMember = useAuthStore((state) => state.isWorkspaceMember);
  const router = useRouter();
  useEffect(() => {
    if (!email) router.replace("/login");
    else if (!isOwner) router.replace(isWorkspaceMember ? "/workspace" : "/");
  }, [email, isOwner, isWorkspaceMember, router]);

  if (!email || !isOwner) return null;

  return (
    <div className="flex flex-1 flex-col gap-6 rounded-lg border bg-background p-6 md:p-8">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="flex items-center gap-2 text-xl font-semibold">
          <Gamepad2 className="size-5" aria-hidden />
          게임 개발실
        </h1>
        <Button variant="ghost" size="sm" className="ml-auto" asChild>
          <Link href="/lounge">
            <ArrowLeft aria-hidden />
            라운지로 돌아가기
          </Link>
        </Button>
      </header>
      <RoutineEditor />
    </div>
  );
}
