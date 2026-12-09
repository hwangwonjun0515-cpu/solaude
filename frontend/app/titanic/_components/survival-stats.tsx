"use client";

import { useEffect, useState } from "react";

import { api } from "@/lib/api";

// 통계 카드 데이터는 백엔드 GET /titanic에서 받아온다
type Stat = { label: string; value: number; unit: string };

// 요약 숫자: 브라우저에서 백엔드를 불러야 해서 Client Component
export function SurvivalStats() {
  const [stats, setStats] = useState<Stat[]>([]);

  useEffect(() => {
    api<Stat[]>("/titanic").then(setStats).catch(() => setStats([]));
  }, []);

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map(({ label, value, unit }) => (
        <section key={label} className="flex flex-col gap-1 rounded-lg border p-4">
          <h3 className="text-sm text-muted-foreground">{label}</h3>
          <p className="text-2xl font-semibold">{value}{unit}</p>
        </section>
      ))}
    </div>
  );
}
