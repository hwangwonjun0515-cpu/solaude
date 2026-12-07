import { useState } from "react";
import type { SubmitEvent } from "react";
import { House, Search, UserRound } from "lucide-react";

import { api } from "@/api";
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

type Result = { question: string; answer: string };

export function Home() {
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function search(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    if (!question || pending) return;
    setError("");
    setPending(true);
    try {
      const { answer } = await api<{ answer: string }>("/search", { question });
      setResult({ question, answer });
    } catch (error) {
      setError(error instanceof Error ? error.message : "검색에 실패했습니다.");
    } finally {
      setPending(false);
    }
  }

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
        {/* 메인 콘텐츠: 검색 결과가 나오는 자리 */}
        <section
          aria-label="검색 결과"
          aria-live="polite"
          className="flex aspect-[2.15/1] w-full flex-col items-center justify-center gap-2 rounded-lg border bg-muted p-6 text-center"
        >
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, textAlign: "center" }}>
            <h4 style={{ margin: 0 }}>Quiz 01. 타이타닉호에 탄 승객은 총 몇 명인가요?</h4>

            <button
              type="button"
              style={{
                background: "transparent",
                border: "1px solid currentColor",
                color: "inherit",
                padding: "4px 8px",
                whiteSpace: "nowrap",
                cursor: "pointer",
              }}
            >
              정답 확인
            </button>
          </div>
          {pending ? (
            <p className="text-muted-foreground">검색 중…</p>
          ) : error ? (
            <p role="alert" className="text-destructive">{error}</p>
          ) : result ? (
            <>
              <p className="text-sm text-muted-foreground">{result.question}</p>
              <p className="text-2xl font-semibold">{result.answer}</p>
            </>
          ) : null}
        </section>

        <form
          role="search"
          className="relative mx-auto mt-auto w-full max-w-xl"
          onSubmit={search}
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
