"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { api } from "@/lib/api";

// 카드에 보여 줄 한글 라벨과 단위. key는 백엔드 TitanicService.get_stats()의 영어 키와 반드시 같아야 한다
// href가 있는 카드는 숫자를 누르면 그 페이지로 이동한다
const DATA_SUMMARY = [
  { label: "학습 데이터", key: "count", unit: "명", href: "/titanic/train" },
  { label: "테스트 데이터", key: "test_count", unit: "명", href: "/titanic/test" },
  { label: "학습 데이터 생존자", key: "survivor_count", unit: "명", href: "/titanic/survivor" },
  { label: "학습 데이터 생존율", key: "survival_rate", unit: "%", href: null },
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
      {DATA_SUMMARY.map(({ label, key, unit, href }) => (
        <section key={key} className="flex flex-col gap-1 rounded-lg border p-4">
          <h3 className="text-sm text-muted-foreground">{label}</h3>
          {href ? (
            <Link href={href} className="text-2xl font-semibold hover:underline">
              {stats[key]}{unit}
            </Link>
          ) : (
            <p className="text-2xl font-semibold">{stats[key]}{unit}</p>
          )}
        </section>
      ))}
    </div>
  );
}
