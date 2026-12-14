"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

import { cn } from "cn";

import { api } from "@/lib/api";
import { TrainDataBrowser } from "./train-data-browser";

// 카드에 보여 줄 한글 라벨과 단위. key는 백엔드 TitanicService.get_stats()의 영어 키와 반드시 같아야 한다
// toggle 카드는 누르면 아래에 train.csv 원본이 펼쳐지고, href가 있는 카드는 숫자를 누르면 그 페이지로 이동한다
const DATA_SUMMARY = [
  { label: "학습 데이터", key: "count", unit: "명", href: null, toggle: true },
  { label: "테스트 데이터", key: "test_count", unit: "명", href: "/titanic/test", toggle: false },
  { label: "학습 데이터 생존자", key: "survivor_count", unit: "명", href: "/titanic/survivor", toggle: false },
  { label: "학습 데이터 생존율", key: "survival_rate", unit: "%", href: null, toggle: false },
] as const;

// GET /titanic 응답 계약 (백엔드 Pydantic 모델 TitanicSummary와 같은 필드)
type TitanicSummary = Record<(typeof DATA_SUMMARY)[number]["key"], number>;

// 요약 숫자: 브라우저에서 백엔드를 불러야 해서 Client Component
export function SurvivalStats() {
  const [stats, setStats] = useState<TitanicSummary | null>(null);
  // 학습 데이터 카드를 눌러 train.csv 원본을 펼쳤는지
  const [isTrainOpen, setIsTrainOpen] = useState(false);

  useEffect(() => {
    api<TitanicSummary>("/titanic").then(setStats).catch(() => setStats(null));
  }, []);

  if (!stats) return null;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {DATA_SUMMARY.map(({ label, key, unit, href, toggle }) =>
          toggle ? (
            <button
              key={key}
              type="button"
              aria-expanded={isTrainOpen}
              aria-controls="train-data"
              onClick={() => setIsTrainOpen(!isTrainOpen)}
              className={cn(
                "flex flex-col gap-1 rounded-lg border p-4 text-left transition-colors hover:bg-muted/50",
                isTrainOpen && "border-2 border-foreground",
              )}
            >
              <span className="flex items-center justify-between text-sm text-muted-foreground">
                {label}
                {isTrainOpen ? <ChevronUp className="size-4" aria-hidden /> : <ChevronDown className="size-4" aria-hidden />}
              </span>
              <span className="text-2xl font-semibold">
                {stats[key]}
                {unit}
              </span>
            </button>
          ) : (
            <section key={key} className="flex flex-col gap-1 rounded-lg border p-4">
              <h3 className="text-sm text-muted-foreground">{label}</h3>
              {href ? (
                <Link href={href} className="text-2xl font-semibold hover:underline">
                  {stats[key]}
                  {unit}
                </Link>
              ) : (
                <p className="text-2xl font-semibold">
                  {stats[key]}
                  {unit}
                </p>
              )}
            </section>
          ),
        )}
      </div>

      {isTrainOpen && (
        <div id="train-data">
          <TrainDataBrowser />
        </div>
      )}
    </div>
  );
}
