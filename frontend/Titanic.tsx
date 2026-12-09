import { useEffect, useState } from "react";
import type { SubmitEvent } from "react";

import { cn } from "cn";

import { api } from "@/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
// frontend/image 폴더에 둔 타이타닉 히어로 이미지
import titanicHero from "@/image/타이타닉.webp";

// 1단계용 더미 데이터: 나중에 실제 데이터·모델 결과로 바꾼다
const steps = ["데이터 탐색", "전처리", "모델 학습", "생존 예측"];

// 통계 카드 데이터는 백엔드 GET /titanic에서 받아온다
type Stat = { label: string; value: number; unit: string };

const algorithms = [
  { name: "Logistic Regression", accuracy: 79 },
  { name: "Decision Tree", accuracy: 77 },
  { name: "Random Forest", accuracy: 82 },
  { name: "KNN", accuracy: 75 },
];

// 더미 예측 규칙: 여성이거나 12세 이하면 생존, 그 외에는 1등석만 생존 (실제 모델 아님)
function predict(sex: string, age: number, pclass: string) {
  return sex === "여성" || age <= 12 || pclass === "1등석";
}

// 입력칸과 같은 모양의 선택 상자
const selectClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

export function Titanic() {
  // 처음에는 기본 입력값(여성 · 25세 · 1등석)의 결과를 보여 준다
  const [survived, setSurvived] = useState(() => predict("여성", 25, "1등석"));
  const [stats, setStats] = useState<Stat[]>([]);

  useEffect(() => {
    api<Stat[]>("/titanic").then(setStats).catch(() => setStats([]));
  }, []);

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setSurvived(predict(String(fields.get("sex")), Number(fields.get("age")), String(fields.get("pclass"))));
  }

  return (
    <main className="flex flex-1 flex-col gap-6">
      <img
        src={titanicHero}
        alt="밤바다에서 기울어지며 가라앉는 타이타닉호"
        // 원본이 450×250px이라 그보다 크게 늘리면 흐려짐 → 원본 크기까지만 보여 주고 가운데 정렬
        className="mx-auto w-full max-w-[450px] rounded-lg border"
      />

      {/* 프로젝트 소개 */}
      <header className="flex items-start justify-between gap-4 border-b pb-4">
        <div className="flex items-center gap-3">
          <img src="/ship.svg" alt="" className="size-8 dark:invert" />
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
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, unit }) => (
          <section key={label} className="flex flex-col gap-1 rounded-lg border p-4">
            <h3 className="text-sm text-muted-foreground">{label}</h3>
            <p className="text-2xl font-semibold">{value}{unit}</p>
          </section>
        ))}
      </div>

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
          <form onSubmit={submit}>
            <FieldGroup className="gap-4">
              <Field>
                <FieldLabel htmlFor="sex">성별</FieldLabel>
                <select id="sex" name="sex" defaultValue="여성" className={selectClass}>
                  <option>여성</option>
                  <option>남성</option>
                </select>
              </Field>
              <Field>
                <FieldLabel htmlFor="age">나이</FieldLabel>
                <Input id="age" name="age" type="number" min={0} max={100} defaultValue={25} required />
              </Field>
              <Field>
                <FieldLabel htmlFor="pclass">객실 등급</FieldLabel>
                <select id="pclass" name="pclass" defaultValue="1등석" className={selectClass}>
                  <option>1등석</option>
                  <option>2등석</option>
                  <option>3등석</option>
                </select>
              </Field>
              <Button type="submit">생존 예측하기</Button>
            </FieldGroup>
          </form>
          <div role="status" className="flex flex-col items-center gap-1 rounded-lg border p-4 text-center">
            <p className="text-sm text-muted-foreground">예측 결과 예시</p>
            <p
              className={cn(
                "text-2xl font-bold",
                survived ? "text-green-600" : "text-red-600",
              )}
            >
              {survived ? "생존" : "사망"}
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
