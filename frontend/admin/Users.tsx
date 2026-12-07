import { useState } from "react";
import { Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { User } from "./data";

export function StatusBadge({ suspended }: { suspended: boolean }) {
  return suspended ? (
    <Badge className="bg-red-100 text-red-800">정지</Badge>
  ) : (
    <Badge className="bg-green-100 text-green-800">정상</Badge>
  );
}

type Pending = { id: number; action: "suspend" | "delete" };

export function Users({
  users,
  onToggleSuspend,
  onDelete,
}: {
  users: User[];
  onToggleSuspend: (id: number) => void;
  onDelete: (id: number) => void;
}) {
  const [query, setQuery] = useState("");
  // 확인/취소를 물어보는 중인 줄과 동작
  const [pending, setPending] = useState<Pending | null>(null);

  const keyword = query.trim().toLowerCase();
  const shown = users.filter(
    (user) => user.name.toLowerCase().includes(keyword) || user.email.toLowerCase().includes(keyword),
  );

  function confirm({ id, action }: Pending) {
    if (action === "suspend") onToggleSuspend(id);
    else onDelete(id);
    setPending(null);
  }

  return (
    <section className="flex flex-col gap-4">
      <div role="search" className="relative w-full max-w-sm">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          placeholder="이름 또는 이메일로 검색"
          aria-label="사용자 검색"
          className="pl-9 shadow-none"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="px-4">이름</TableHead>
              <TableHead>이메일</TableHead>
              <TableHead>상태</TableHead>
              <TableHead>관리</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                  검색 결과가 없어요.
                </TableCell>
              </TableRow>
            )}
            {shown.map((user) => {
              const asking = pending?.id === user.id ? pending : null;
              const suspendLabel = user.suspended ? "복구" : "정지";
              return (
                <TableRow key={user.id}>
                  <TableCell className="px-4 font-medium">{user.name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <StatusBadge suspended={user.suspended} />
                  </TableCell>
                  <TableCell>
                    {asking ? (
                      <div className="flex items-center gap-2">
                        <span className="text-sm">
                          {asking.action === "delete" ? "삭제" : suspendLabel}할까요?
                        </span>
                        <Button size="sm" onClick={() => confirm(asking)}>
                          확인
                        </Button>
                        <Button variant="outline" size="sm" className="shadow-none" onClick={() => setPending(null)}>
                          취소
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="shadow-none"
                          onClick={() => setPending({ id: user.id, action: "suspend" })}
                        >
                          {suspendLabel}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="shadow-none"
                          onClick={() => setPending({ id: user.id, action: "delete" })}
                        >
                          삭제
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
