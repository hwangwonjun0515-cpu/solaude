"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, BookUser } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import type { Contact } from "@/lib/mail-api";
import { useAuthStore } from "@/stores/auth-store";

type Loaded = { contacts: Contact[] } | { error: string };

// 주소록 관리 화면: 메일 관리의 [주소록]을 누르면 오는 곳. Supabase users 테이블에 등록된 회원 목록을 보여 준다
export default function AdminContactsPage() {
  const email = useAuthStore((state) => state.email);
  const isAdmin = useAuthStore((state) => state.isAdmin);
  const isOwner = useAuthStore((state) => state.isOwner);
  const router = useRouter();
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  // 메일 화면과 같은 기준: 비로그인 → /login, 관리자 아님 → 홈, 주인 아님 → 작업장 (API도 서버에서 주인만 허용)
  useEffect(() => {
    if (!email) router.replace("/login");
    else if (!isAdmin) router.replace("/");
    else if (!isOwner) router.replace("/workspace");
  }, [email, isAdmin, isOwner, router]);

  useEffect(() => {
    if (!isOwner) return;
    api<Contact[]>("/admin/mail/contacts").then(
      (contacts) => setLoaded({ contacts }),
      (error: Error) => setLoaded({ error: error.message }),
    );
  }, [isOwner]);

  if (!email || !isOwner) return null;

  return (
    <div className="flex flex-1 flex-col gap-6 rounded-lg border bg-background p-6 md:p-8">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="mr-2 flex items-center gap-2 text-xl font-semibold">
          <BookUser className="size-5" aria-hidden />
          주소록
        </h1>
        {loaded && "contacts" in loaded && (
          <span className="text-sm text-muted-foreground">회원 {loaded.contacts.length}명</span>
        )}
        <Button variant="ghost" size="sm" className="ml-auto" asChild>
          <Link href="/admin/mail">
            <ArrowLeft aria-hidden />
            메일 관리로 돌아가기
          </Link>
        </Button>
      </header>

      {!loaded ? (
        <p className="text-sm text-muted-foreground">회원 목록 불러오는 중...</p>
      ) : "error" in loaded ? (
        <p role="alert" className="text-sm text-destructive">{loaded.error}</p>
      ) : loaded.contacts.length === 0 ? (
        <p className="text-sm text-muted-foreground">볼 수 있는 회원이 없습니다.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>이름</TableHead>
              <TableHead>이메일</TableHead>
              <TableHead>팀</TableHead>
              <TableHead>권한</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loaded.contacts.map((contact, index) => (
              <TableRow key={contact.email ?? index}>
                <TableCell className="font-medium">{contact.name ?? "-"}</TableCell>
                <TableCell>{contact.email ?? "-"}</TableCell>
                <TableCell>{contact.team ?? "-"}</TableCell>
                <TableCell>{contact.is_admin ? <Badge>관리자</Badge> : <span className="text-muted-foreground">회원</span>}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
