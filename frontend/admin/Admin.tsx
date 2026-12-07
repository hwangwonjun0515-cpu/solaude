import { useState } from "react";
import { Flag, House, LayoutDashboard, Settings as SettingsIcon, UserRound, Users as UsersIcon } from "lucide-react";

import { api } from "@/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dashboard } from "./Dashboard";
import { initialReports, initialUsers } from "./data";
import { Reports } from "./Reports";
import { Settings, type SettingKey } from "./Settings";
import { Users } from "./Users";

type Page = "dashboard" | "users" | "reports" | "settings";

const menu = [
  { page: "dashboard", label: "대시보드", icon: LayoutDashboard },
  { page: "users", label: "사용자", icon: UsersIcon },
  { page: "reports", label: "신고·문의", icon: Flag },
  { page: "settings", label: "설정", icon: SettingsIcon },
] as const;

export function Admin({ onLogout }: { onLogout: () => void }) {
  const [page, setPage] = useState<Page>("dashboard");
  const [notice, setNotice] = useState("");
  const [users, setUsers] = useState(initialUsers);
  const [reports, setReports] = useState(initialReports);
  const [settings, setSettings] = useState<Record<SettingKey, boolean>>({
    signup: true,
    maintenance: false,
    emailAlert: true,
  });
  const [loggingOut, setLoggingOut] = useState(false);

  const openReports = reports.filter((report) => !report.done).length;
  const nameOf = (id: number) => users.find((user) => user.id === id)?.name;

  function toggleSuspend(id: number) {
    const user = users.find((item) => item.id === id);
    if (!user) return;
    setUsers((items) => items.map((item) => (item.id === id ? { ...item, suspended: !item.suspended } : item)));
    setNotice(`${user.name} 님을 ${user.suspended ? "복구" : "정지"}했어요.`);
  }

  function deleteUser(id: number) {
    setNotice(`${nameOf(id)} 님을 삭제했어요.`);
    setUsers((items) => items.filter((item) => item.id !== id));
  }

  function resolveReport(id: number) {
    setReports((items) => items.map((item) => (item.id === id ? { ...item, done: true } : item)));
    setNotice(`"${reports.find((item) => item.id === id)?.title}" 신고를 처리했어요.`);
  }

  function toggleSetting(key: SettingKey, label: string, on: boolean) {
    setSettings((items) => ({ ...items, [key]: on }));
    setNotice(`${label} 설정을 ${on ? "켰어요" : "껐어요"}.`);
  }

  async function logout() {
    setLoggingOut(true);
    try {
      await api("/logout", {});
      onLogout();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "로그아웃 오류");
    } finally {
      setLoggingOut(false);
    }
  }

  const title = menu.find((item) => item.page === page)!.label;

  return (
    <div className="grid min-h-svh grid-cols-1 bg-background font-sans md:grid-cols-[14rem_1fr]">
      <nav aria-label="관리자 메뉴" className="flex flex-col gap-1 border-b p-4 md:border-r md:border-b-0">
        <p className="mb-4 flex h-8 items-center gap-1.5 px-3 text-base font-semibold">
          <House className="size-5" aria-hidden />
          Solaude
        </p>
        {menu.map(({ page: target, label, icon: Icon }) => (
          <Button
            key={target}
            variant={page === target ? "secondary" : "ghost"}
            aria-current={page === target ? "page" : undefined}
            className={page === target ? "justify-start font-semibold" : "justify-start font-normal"}
            onClick={() => setPage(target)}
          >
            <Icon aria-hidden />
            {label}
            {target === "reports" && openReports > 0 && (
              <Badge className="ml-auto bg-yellow-100 text-yellow-800" aria-label={`처리할 신고 ${openReports}개`}>
                {openReports}
              </Badge>
            )}
          </Button>
        ))}
      </nav>

      <div className="flex min-w-0 flex-col gap-4 p-6 md:p-8">
        <header className="flex h-8 items-center justify-between gap-4">
          <h1 className="text-xl font-semibold">{title}</h1>
          <div className="flex items-center gap-2">
            <UserRound className="size-5 text-muted-foreground" aria-hidden />
            <span className="text-sm font-medium">관리자</span>
            <Button variant="outline" size="sm" className="shadow-none" onClick={logout} disabled={loggingOut}>
              {loggingOut ? "로그아웃 중…" : "로그아웃"}
            </Button>
          </div>
        </header>

        {/* 방금 한 동작을 알려 주는 안내 문구 */}
        <p role="status" className="min-h-9 rounded-lg border px-4 py-2 text-sm text-muted-foreground">
          {notice || "안내할 내용이 없어요."}
        </p>

        <main className="flex min-w-0 flex-col gap-6 pt-2">
          {page === "dashboard" && (
            <Dashboard users={users} openReports={openReports} onShowUsers={() => setPage("users")} />
          )}
          {page === "users" && <Users users={users} onToggleSuspend={toggleSuspend} onDelete={deleteUser} />}
          {page === "reports" && <Reports reports={reports} onResolve={resolveReport} />}
          {page === "settings" && <Settings values={settings} onChange={toggleSetting} />}
        </main>
      </div>
    </div>
  );
}
