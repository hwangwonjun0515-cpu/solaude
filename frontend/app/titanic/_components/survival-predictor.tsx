"use client";

import { useState } from "react";
import type { SubmitEvent } from "react";

import { cn } from "cn";

import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

// 더미 예측 규칙: 여성이거나 12세 이하면 생존, 그 외에는 1등석만 생존 (실제 모델 아님)
function predict(sex: string, age: number, pclass: string) {
  return sex === "여성" || age <= 12 || pclass === "1등석";
}

// 예측 폼과 결과: 입력에 따라 결과가 바뀌어야 해서 Client Component
export function SurvivalPredictor() {
  // 처음에는 기본 입력값(여성 · 25세 · 1등석)의 결과를 보여 준다
  const [survived, setSurvived] = useState(() => predict("여성", 25, "1등석"));

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setSurvived(predict(String(fields.get("sex")), Number(fields.get("age")), String(fields.get("pclass"))));
  }

  return (
    <>
      <form onSubmit={submit}>
        <FieldGroup className="gap-4">
          <Field>
            <FieldLabel htmlFor="sex">성별</FieldLabel>
            <NativeSelect id="sex" name="sex" defaultValue="여성">
              <NativeSelectOption>여성</NativeSelectOption>
              <NativeSelectOption>남성</NativeSelectOption>
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor="age">나이</FieldLabel>
            <Input id="age" name="age" type="number" min={0} max={100} defaultValue={25} required />
          </Field>
          <Field>
            <FieldLabel htmlFor="pclass">객실 등급</FieldLabel>
            <NativeSelect id="pclass" name="pclass" defaultValue="1등석">
              <NativeSelectOption>1등석</NativeSelectOption>
              <NativeSelectOption>2등석</NativeSelectOption>
              <NativeSelectOption>3등석</NativeSelectOption>
            </NativeSelect>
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
    </>
  );
}
