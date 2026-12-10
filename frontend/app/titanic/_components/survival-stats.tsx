"use client";

import { useEffect, useState } from "react";

import { api } from "@/lib/api";

// 카드에 보여 줄 한글 라벨과 단위. key는 백엔드 TitanicService.get_stats()의 영어 키와 반드시 같아야 한다
const DATA_SUMMARY = [
  { label: "학습 데이터", key: "count", unit: "명" },
  { label: "테스트 데이터", key: "test_count", unit: "명" },
  { label: "학습 데이터 생존자", key: "survivor_count", unit: "명" },
  { label: "학습 데이터 생존율", key: "survival_rate", unit: "%" },
] as const;

// GET /titanic 응답 계약 (백엔드 Pydantic 모델 TitanicSummary와 같은 필드)
type TitanicSummary = Record<(typeof DATA_SUMMARY)[number]["key"], number>;

// 요약 숫자: 브라우저에서 백엔드를 불러야 해서 Client Component
export function SurvivalStats() {
  const [stats, setStats] = useState<TitanicSummary | null>(null);

  useEffect(() => {
    api<TitanicSummary>("/titanic").then(setStats).catch(() => setStats(null));
  }, []);

  if (!stats) return null;

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {DATA_SUMMARY.map(({ label, key, unit }) => (
        <section key={key} className="flex flex-col gap-1 rounded-lg border p-4">
          <h3 className="text-sm text-muted-foreground">{label}</h3>
          <p className="text-2xl font-semibold">{stats[key]}{unit}</p>
        </section>
      ))}
    </div>
  );
}
