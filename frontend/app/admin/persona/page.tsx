"use client";

import { useEffect } from "react";
import { ArrowLeft, ScrollText } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuthStore } from "@/stores/auth-store";

// 사주 관리 화면: 라운지의 "persona" 캐릭터를 누르면 오는 곳. 사주풀이 기능이 생기면 여기서 관리한다
export default function AdminPersonaPage() {
  const email = useAuthStore((state) => state.email);
  const isAdmin = useAuthStore((state) => state.isAdmin);
  const router = useRouter();
  // 로그인하지 않았으면 /login, 관리자 계정이 아니면 홈(/)으로 보냄
  useEffect(() => {
    if (!email) router.replace("/login");
    else if (!isAdmin) router.replace("/");
  }, [email, isAdmin, router]);

  if (!email || !isAdmin) return null;

  return (
    <div className="flex flex-1 flex-col gap-6 rounded-lg border bg-background p-6 md:p-8">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="mr-2 flex items-center gap-2 text-xl font-semibold">
          <ScrollText className="size-5" aria-hidden />
          사주 관리
        </h1>
        <Button variant="ghost" size="sm" className="ml-auto" asChild>
          <Link href="/lounge">
            <ArrowLeft aria-hidden />
            라운지로 돌아가기
          </Link>
        </Button>
      </header>

      <Card>
        <CardHeader className="flex flex-row items-center gap-4">
          <Image src="/persona-seal.svg" alt="" width={40} height={40} className="size-10" />
          <div className="flex flex-col gap-1.5">
            <CardTitle className="flex items-center gap-2">
              사주풀이 페이지
              <Badge variant="secondary">준비 중</Badge>
            </CardTitle>
            <CardDescription>사주풀이 기능은 아직 없습니다. 기능이 생기면 이 화면에서 관리합니다.</CardDescription>
          </div>
        </CardHeader>
      </Card>
    </div>
  );
}
