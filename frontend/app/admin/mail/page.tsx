"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, BookUser, Inbox, Mail, PenLine } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/auth-store";
import { MailCompose } from "./_components/mail-compose";
import { MailList } from "./_components/mail-list";

type View = "list" | "write";

// 메일 관리 화면: 라운지의 "메일 관리자" 캐릭터를 누르면 오는 곳. 기본은 [메일 목록], [메일 쓰기]를 누르면 아래가 쓰기 화면으로 바뀐다
export default function AdminMailPage() {
  const email = useAuthStore((state) => state.email);
  const isAdmin = useAuthStore((state) => state.isAdmin);
  const isOwner = useAuthStore((state) => state.isOwner);
  const router = useRouter();
  const [view, setView] = useState<View>("list");
  // 로그인하지 않았으면 /login, 관리자가 아니면 홈(/), 팀원이지만 주인이 아니면 작업장(/workspace)으로 보냄
  // (메일 API도 서버에서 주인이 아니면 403으로 막는다)
  useEffect(() => {
    if (!email) router.replace("/login");
    else if (!isAdmin) router.replace("/");
    else if (!isOwner) router.replace("/workspace");
  }, [email, isAdmin, isOwner, router]);

  if (!email || !isOwner) return null;

  const tabs = [
    { value: "list", label: "메일 목록", icon: Inbox },
    { value: "write", label: "메일 쓰기", icon: PenLine },
  ] as const;

  return (
    <div className="flex flex-1 flex-col gap-6 rounded-lg border bg-background p-6 md:p-8">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="mr-2 flex items-center gap-2 text-xl font-semibold">
          <Mail className="size-5" aria-hidden />
          메일 관리
        </h1>
        {tabs.map(({ value, label, icon: Icon }) => (
          <Button
            key={value}
            variant={view === value ? "default" : "outline"}
            size="sm"
            aria-pressed={view === value}
            onClick={() => setView(value)}
          >
            <Icon aria-hidden />
            {label}
          </Button>
        ))}
        <Button variant="outline" size="sm" asChild>
          <Link href="/admin/mail/contacts">
            <BookUser aria-hidden />
            주소록
          </Link>
        </Button>
        <Button variant="ghost" size="sm" className="ml-auto" asChild>
          <Link href="/lounge">
            <ArrowLeft aria-hidden />
            라운지로 돌아가기
          </Link>
        </Button>
      </header>

      {view === "list" ? <MailList /> : <MailCompose />}
    </div>
  );
}
