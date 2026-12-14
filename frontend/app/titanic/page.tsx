import Image from "next/image";

import { Badge } from "@/components/ui/badge";
import { FeatureTable } from "./_components/feature-table";
import { SurvivalPredictor } from "./_components/survival-predictor";
import { SurvivalStats } from "./_components/survival-stats";
import { TocButton } from "./_components/toc-button";
import titanicHero from "./titanic.webp";

// 고정된 글과 그림은 서버에서 미리 그리는 Server Component
// 백엔드 데이터(통계·피처 표)와 버튼·폼이 있는 부분만 브라우저에서 동작하는 Client Component

// 04 모델 학습용 더미 데이터: 나중에 실제 모델 결과로 바꾼다
const algorithms = [
  { name: "Logistic Regression", accuracy: 79 },
  { name: "Decision Tree", accuracy: 77 },
  { name: "Random Forest", accuracy: 82 },
  { name: "KNN", accuracy: 75 },
];

// 번호 붙은 섹션 제목 공통 모양 (scroll-mt: 목차로 이동할 때 제목이 화면 맨 위에 붙지 않게)
const sectionClass = "flex scroll-mt-8 flex-col gap-4 border-t pt-6";

export default function TitanicPage() {
  return (
    <main className="flex flex-1 flex-col gap-4">
      <div className="flex justify-end">
        <TocButton />
      </div>

      <Image
        src={titanicHero}
        alt="밤바다에서 기울어지며 가라앉는 타이타닉호"
        // 화면 맨 위에 바로 보이는 그림이라 lazy(나중에 불러오기) 대신 바로 불러옴
        loading="eager"
        // 원본이 450×250px이라 그보다 크게 늘리면 흐려짐 → 원본 크기까지만 보여 주고 가운데 정렬
        className="mx-auto w-full max-w-[450px] rounded-lg border"
      />

      {/* 프로젝트 전체를 감싸는 카드 */}
      <div className="flex flex-col gap-6 rounded-xl border bg-card p-6">
        {/* 프로젝트 소개 */}
        <header className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <Image src="/ship.svg" alt="" width={40} height={40} className="size-10 dark:invert" />
            <div>
              <h2 className="text-xl font-bold">타이타닉 생존자 예측</h2>
              <p className="text-sm text-muted-foreground">Titanic · Machine Learning Project</p>
            </div>
          </div>
          <Badge variant="secondary">실습 프로젝트 01</Badge>
        </header>

        {/* 01 데이터 탐색 */}
        <section id="explore" className={sectionClass}>
          <h3 className="text-lg font-bold">01 데이터 탐색</h3>
          <SurvivalStats />
        </section>

        {/* 02 데이터 진단 및 전처리 (+ 03 전처리 결과는 FeatureTable 안에서 적용 결과와 함께 보여 줌) */}
        <section id="preprocess" className={sectionClass}>
          <h3 className="text-lg font-bold">02 데이터 진단 및 전처리</h3>
          {/* 설명·척도 안내·표는 적용 후 접혀야 해서 FeatureTable(Client Component) 안에 있음 */}
          <FeatureTable />
        </section>

        {/* 04 모델 학습: 알고리즘 성능 비교 */}
        <section id="train" className={sectionClass}>
          <div>
            <h3 className="text-lg font-bold">04 모델 학습</h3>
            <p className="text-sm text-muted-foreground">알고리즘 성능 비교 · 정확도 · 예시 데이터</p>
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

        {/* 05 생존 예측 */}
        <section id="predict" className={sectionClass}>
          <div>
            <h3 className="text-lg font-bold">05 생존 예측</h3>
            <p className="text-sm text-muted-foreground">나의 생존 가능성 예측 · 내가 타이타닉에 탑승했다면?</p>
          </div>
          <SurvivalPredictor />
        </section>
      </div>
    </main>
  );
}
