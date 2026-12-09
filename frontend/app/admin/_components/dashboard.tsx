import { cn } from "cn";

import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { todayUsage, type User } from "./data";
import { StatusBadge } from "./users";

function SummaryCard({ label, value, warn = false }: { label: string; value: string; warn?: boolean }) {
  return (
    <section className={cn("flex flex-col gap-1 rounded-lg border p-4", warn && "border-yellow-300 bg-yellow-50 dark:border-yellow-700 dark:bg-yellow-950")}>
      <h2 className="text-sm text-muted-foreground">{label}</h2>
      <p className="text-2xl font-semibold">{value}</p>
    </section>
  );
}

export function Dashboard({
  users,
  openReports,
  onShowUsers,
}: {
  users: User[];
  openReports: number;
  onShowUsers: () => void;
}) {
  const recent = [...users].sort((a, b) => b.joined.localeCompare(a.joined)).slice(0, 3);

  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <SummaryCard label="전체 사용자" value={`${users.length}명`} />
        <SummaryCard label="정지된 사용자" value={`${users.filter((user) => user.suspended).length}명`} />
        <SummaryCard label="오늘 사용량" value={`${todayUsage}회`} />
        <SummaryCard label="처리할 신고" value={`${openReports}건`} warn={openReports > 0} />
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">최근 가입한 사용자</h2>
          <Button variant="outline" size="sm" className="shadow-none" onClick={onShowUsers}>
            전체 보기
          </Button>
        </div>
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="px-4">이름</TableHead>
                <TableHead>이메일</TableHead>
                <TableHead>가입일</TableHead>
                <TableHead>상태</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recent.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="px-4 font-medium">{user.name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>{user.joined}</TableCell>
                  <TableCell>
                    <StatusBadge suspended={user.suspended} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>
    </>
  );
}
