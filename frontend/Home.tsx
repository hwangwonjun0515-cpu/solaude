import { useState } from "react";
import type { SubmitEvent } from "react";
import { Search } from "lucide-react";

import { api } from "@/api";
import { Input } from "@/components/ui/input";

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
    // 네비게이션과 좌우 패널은 Layout에 있고, 여기는 가운데 화면만 그린다
    <main className="flex min-w-0 flex-1 flex-col gap-6">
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
  );
}
