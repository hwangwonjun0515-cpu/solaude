import Image from "next/image";

import { cn } from "cn";

import { Badge } from "@/components/ui/badge";
import { SurvivalPredictor } from "./_components/survival-predictor";
import { SurvivalStats } from "./_components/survival-stats";
import titanicHero from "./titanic.webp";

// 고정된 글과 그림은 서버에서 미리 그리는 Server Component
// 백엔드 통계(SurvivalStats)와 예측 폼(SurvivalPredictor)만 브라우저에서 동작하는 Client Component

// 1단계용 더미 데이터: 나중에 실제 데이터·모델 결과로 바꾼다
const steps = ["데이터 탐색", "전처리", "모델 학습", "생존 예측"];

const algorithms = [
  { name: "Logistic Regression", accuracy: 79 },
  { name: "Decision Tree", accuracy: 77 },
  { name: "Random Forest", accuracy: 82 },
  { name: "KNN", accuracy: 75 },
];

export default function TitanicPage() {
  return (
    <main className="flex flex-1 flex-col gap-6">
      <Image
        src={titanicHero}
        alt="밤바다에서 기울어지며 가라앉는 타이타닉호"
        // 화면 맨 위에 바로 보이는 그림이라 lazy(나중에 불러오기) 대신 바로 불러옴
        loading="eager"
        // 원본이 450×250px이라 그보다 크게 늘리면 흐려짐 → 원본 크기까지만 보여 주고 가운데 정렬
        className="mx-auto w-full max-w-[450px] rounded-lg border"
      />

      {/* 프로젝트 소개 */}
      <header className="flex items-start justify-between gap-4 border-b pb-4">
        <div className="flex items-center gap-3">
          <Image src="/ship.svg" alt="" width={32} height={32} className="size-8 dark:invert" />
          <div>
            <h2 className="text-xl font-bold">타이타닉 생존자 예측</h2>
            <p className="text-sm text-muted-foreground">Titanic · Machine Learning Project</p>
          </div>
        </div>
        <Badge variant="outline">실습 프로젝트 01</Badge>
      </header>

      {/* 진행 단계: 지금은 1단계(데이터 탐색) */}
      <ol className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        {steps.map((step, index) => (
          <li
            key={step}
            aria-current={index === 0 ? "step" : undefined}
            className={cn(index === 0 ? "font-semibold" : "text-muted-foreground")}
          >
            {index + 1}. {step}
          </li>
        ))}
      </ol>

      {/* 요약 숫자 */}
      <SurvivalStats />

      <div className="grid gap-4 lg:grid-cols-2">
        {/* 알고리즘 성능 비교 */}
        <section className="flex flex-col gap-4 rounded-lg border p-4">
          <div>
            <h3 className="font-semibold">알고리즘 성능 비교</h3>
            <p className="text-sm text-muted-foreground">정확도 · 예시 데이터</p>
          </div>
          <ul className="flex flex-col gap-4">
            {algorithms.map(({ name, accuracy }) => (
              <li key={name} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-sm">
                  <span>{name}</span>
                  <span className="font-medium">{accuracy}%</span>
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
        </section>

        {/* 나의 생존 가능성 예측 */}
        <section className="flex flex-col gap-4 rounded-lg border p-4">
          <div>
            <h3 className="font-semibold">나의 생존 가능성 예측</h3>
            <p className="text-sm text-muted-foreground">내가 타이타닉에 탑승했다면?</p>
          </div>
          <SurvivalPredictor />
        </section>
      </div>
    </main>
  );
}
