"use client";

import { useState } from "react";
import type { SubmitEvent } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";

// 비밀번호 설정·변경: 비밀번호로 로그인했으면 현재 비밀번호도 묻고, 인증코드·구글로 로그인했으면 새 비밀번호만 받는다
export default function PasswordPage() {
  const email = useAuthStore((state) => state.email);
  const needsCurrentPassword = useAuthStore((state) => state.needsCurrentPassword);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    if (fields.get("new_password") !== fields.get("confirm_password")) {
      setError("새 비밀번호가 서로 다릅니다.");
      return;
    }
    setError("");
    setPending(true);
    try {
      await api("/auth/password", {
        current_password: fields.get("current_password"),
        new_password: fields.get("new_password"),
      });
      setDone(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : "비밀번호를 바꾸지 못했습니다.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <h1>{needsCurrentPassword ? "비밀번호 변경" : "비밀번호 설정"}</h1>
          </CardTitle>
          <CardDescription>
            {!email
              ? "로그인한 뒤 이용해 주세요."
              : done
                ? "비밀번호를 저장했습니다. 다음부터 새 비밀번호로 로그인하세요."
                : email}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!email || done ? (
            <Button asChild className="w-full">
              {/* 로그인 화면은 로그인한 사람을 권한에 맞는 화면으로 보낸다 */}
              <Link href="/login">{done ? "계속하기" : "로그인하기"}</Link>
            </Button>
          ) : (
            <form onSubmit={submit}>
              <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
              <FieldGroup>
                {needsCurrentPassword && (
                  <Field>
                    <FieldLabel htmlFor="current_password">현재 비밀번호</FieldLabel>
                    <Input
                      id="current_password"
                      name="current_password"
                      type="password"
                      autoComplete="current-password"
                      maxLength={72}
                      required
                    />
                  </Field>
                )}
                <Field>
                  <FieldLabel htmlFor="new_password">새 비밀번호</FieldLabel>
                  <Input
                    id="new_password"
                    name="new_password"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={72}
                    required
                  />
                  <FieldDescription>8자 이상으로 정해 주세요.</FieldDescription>
                </Field>
                <Field>
                  <FieldLabel htmlFor="confirm_password">새 비밀번호 확인</FieldLabel>
                  <Input
                    id="confirm_password"
                    name="confirm_password"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={72}
                    required
                  />
                </Field>
                <FieldError>{error}</FieldError>
                <Button type="submit" disabled={pending}>
                  {pending ? "저장 중…" : "비밀번호 저장"}
                </Button>
              </FieldGroup>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
