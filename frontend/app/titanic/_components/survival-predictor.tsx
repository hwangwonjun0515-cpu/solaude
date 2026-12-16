"use client";

import { useState } from "react";
import type { SubmitEvent } from "react";

import { cn } from "cn";

import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { api } from "@/lib/api";

// POST /predict 요청·응답 계약 (백엔드 Pydantic 모델 PredictRequest·PredictResult와 같은 필드)
type PredictRequest = {
  gender: "male" | "female";
  age: number;
  pclass: 1 | 2 | 3;
};

type PredictResult = {
  survived: boolean;
  algorithm: string;
};

// 예측 폼과 결과: 입력을 백엔드로 보내고 받은 결과를 보여 줘야 해서 Client Component
export function SurvivalPredictor() {
  const [result, setResult] = useState<PredictResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [predicting, setPredicting] = useState(false);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    // 셀렉트 값은 백엔드가 정한 영어 코드·숫자 그대로 보낸다 (화면 글자만 한글)
    const gender = fields.get("gender") === "male" ? "male" : "female";
    const pclass = Number(fields.get("pclass"));
    if (pclass !== 1 && pclass !== 2 && pclass !== 3) return;
    const request: PredictRequest = { gender, age: Number(fields.get("age")), pclass };
    setPredicting(true);
    setError(null);
    try {
      setResult(await api<PredictResult>("/predict", request));
    } catch (reason) {
      setResult(null);
      setError(reason instanceof Error ? reason.message : "생존 여부를 예측하지 못했습니다.");
    } finally {
      setPredicting(false);
    }
  }

  return (
    <>
      <form onSubmit={submit}>
        <FieldGroup className="gap-4">
          <Field>
            <FieldLabel htmlFor="gender">성별</FieldLabel>
            <NativeSelect id="gender" name="gender" defaultValue="female">
              <NativeSelectOption value="female">여성</NativeSelectOption>
              <NativeSelectOption value="male">남성</NativeSelectOption>
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor="age">나이</FieldLabel>
            <Input id="age" name="age" type="number" min={0} max={100} defaultValue={25} required />
          </Field>
          <Field>
            <FieldLabel htmlFor="pclass">객실 등급</FieldLabel>
            <NativeSelect id="pclass" name="pclass" defaultValue="1">
              <NativeSelectOption value="1">1등석</NativeSelectOption>
              <NativeSelectOption value="2">2등석</NativeSelectOption>
              <NativeSelectOption value="3">3등석</NativeSelectOption>
            </NativeSelect>
          </Field>
          <Button type="submit" disabled={predicting}>
            {predicting ? "예측 중…" : "생존 예측하기"}
          </Button>
        </FieldGroup>
      </form>
      <div role="status" className="flex flex-col items-center gap-1 rounded-lg border p-4 text-center">
        {error ? (
          <p className="text-sm text-destructive">{error}</p>
        ) : result ? (
          <>
            <p className="text-sm text-muted-foreground">예측 결과 ({result.algorithm} · 성별·나이·객실 등급으로 학습)</p>
            <p className={cn("text-2xl font-bold", result.survived ? "text-green-600" : "text-red-600")}>
              {result.survived ? "생존" : "사망"}
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">정보를 입력하고 생존 예측하기를 누르세요.</p>
        )}
      </div>
    </>
  );
}
