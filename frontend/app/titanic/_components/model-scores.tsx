"use client";

import { useEffect, useState } from "react";

import { api } from "@/lib/api";

// GET /titanic/scores 응답 계약 (백엔드 Pydantic 모델 AlgorithmScore와 같은 필드)
type AlgorithmScore = {
  rank: number;
  name: string;
  score: number;
  accuracy: number;
};

// 04 모델 학습: 백엔드가 교차검증으로 채점한 알고리즘별 정확도를 순위대로 보여 줌
export function ModelScores() {
  const [scores, setScores] = useState<AlgorithmScore[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<AlgorithmScore[]>("/titanic/scores")
      .then(setScores)
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "학습 결과를 불러오지 못했습니다."));
  }, []);

  if (error) return <p className="text-sm text-destructive">{error}</p>;
  if (!scores) return <p className="text-sm text-muted-foreground">모델 학습 중…</p>;

  return (
    <ul className="flex flex-col gap-4">
      {scores.map(({ rank, name, score, accuracy }) => (
        <li key={name} className="flex flex-col gap-1.5">
          <div className="flex justify-between gap-4 text-sm">
            <span>
              <span className="mr-2 text-muted-foreground">{rank}</span>
              {name}
            </span>
            <span>
              <span className="mr-2 text-muted-foreground">{score.toFixed(4)}</span>
              <span className="font-medium">{accuracy.toFixed(1)}%</span>
            </span>
          </div>
          <div
            role="meter"
            aria-label={`${name} 정확도`}
            aria-valuenow={accuracy}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 rounded-full bg-muted"
          >
            <div className="h-full rounded-full bg-foreground/60" style={{ width: `${accuracy}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
