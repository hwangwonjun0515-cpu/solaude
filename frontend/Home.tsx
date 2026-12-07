import { House, ImageIcon, Search, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// 와이어프레임의 좌우 세로 패널 (내용은 아직 정해지지 않음)
function SidePanel({ title, text }: { title: string; text: string }) {
  return (
    <aside className="hidden flex-col items-center justify-center gap-2 rounded-lg border bg-card px-2 text-center shadow-sm md:flex">
      <p className="text-base font-medium">{title}</p>
      <p className="text-xs text-muted-foreground">{text}</p>
    </aside>
  );
}

export function Home() {
  return (
    // 1행: 로고 · 로그인 줄 / 2행: 좌우 패널과 본문 → 패널은 로그인 줄 아래에서 시작
    <div className="grid min-h-svh grid-cols-1 gap-6 bg-background p-6 font-sans md:grid-cols-[7rem_1fr_7rem] md:grid-rows-[auto_1fr] md:p-8">
      <a href="#" className="flex h-8 items-center gap-1.5 text-base md:justify-center font-semibold whitespace-nowrap">
        <House className="size-5" aria-hidden />
        Solaude
      </a>

      <div className="hidden md:block" />

      {/* 오른쪽 패널 위 칸 */}
      <header className="flex h-8 items-center justify-end gap-2 md:justify-center">
        <UserRound className="size-5 text-muted-foreground" aria-hidden />
        <Button asChild variant="outline" size="sm">
          <a href="#login">로그인</a>
        </Button>
      </header>

      <SidePanel title="왼쪽 패널" text="내용 준비 중" />

      <main className="flex min-w-0 flex-col gap-6">
        {/* 와이어프레임의 X 표시 박스: 대표 이미지가 들어갈 자리 */}
        <section
          aria-label="대표 이미지"
          className="flex aspect-[2.15/1] w-full items-center justify-center rounded-lg border bg-muted text-muted-foreground"
        >
          <ImageIcon className="size-12" aria-hidden />
        </section>

        {/* 아직 기능 없음: 검색 API가 생기면 api()로 연결 */}
        <form
          role="search"
          className="relative mx-auto mt-auto w-full max-w-xl"
          onSubmit={(event) => event.preventDefault()}
        >
          <Search
            className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            name="q"
            placeholder="search"
            aria-label="검색"
            className="h-12 rounded-full pl-11"
          />
        </form>
      </main>

      <SidePanel title="오른쪽 패널" text="내용 준비 중" />
    </div>
  );
}
