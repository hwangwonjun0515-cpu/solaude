import { useState } from "react";
import type { SubmitEvent } from "react";
import { cn } from "cn";

import type { CodePurpose } from "@/components/code-form";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function LoginForm({
  onLogin,
  onStartCode,
  initialError = "",
  className,
  ...props
}: React.ComponentProps<"div"> & {
  onLogin: (email: string) => void;
  onStartCode: (purpose: CodePurpose) => void;
  initialError?: string;
}) {
  const [error, setError] = useState(initialError);
  const [pending, setPending] = useState(false);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    setError("");
    setPending(true);

    try {
      const user = await api<{ email: string }>("/login", {
        email: fields.get("email"),
        password: fields.get("password"),
      });
      onLogin(user.email);
    } catch (error) {
      setError(error instanceof Error ? error.message : "로그인에 실패했습니다.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader>
          <CardTitle>
            <h1>Solaude 로그인</h1>
          </CardTitle>
          <CardDescription>등록된 이메일로 로그인하세요.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="email">이메일</FieldLabel>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  placeholder="m@example.com"
                  required
                />
              </Field>
              <Field>
                <div className="flex items-center">
                  <FieldLabel htmlFor="password">비밀번호</FieldLabel>
                  <button
                    type="button"
                    onClick={() => onStartCode("reset")}
                    className="ml-auto inline-block text-sm underline-offset-4 hover:underline"
                  >
                    비밀번호를 잊으셨나요?
                  </button>
                </div>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                />
              </Field>
              <FieldError>{error}</FieldError>
              <Field>
                <Button type="submit" disabled={pending}>
                  {pending ? "로그인 중…" : "로그인"}
                </Button>
                {/* 페이지 이동으로 백엔드 /auth/google에 들어가 구글 로그인 후 돌아온다 */}
                <Button variant="outline" asChild>
                  <a href="/api/auth/google">Google로 로그인</a>
                </Button>
                <FieldDescription className="text-center">
                  처음이신가요?{" "}
                  <button
                    type="button"
                    onClick={() => onStartCode("signup")}
                    className="underline underline-offset-4 hover:text-primary"
                  >
                    회원가입 · 첫 로그인
                  </button>
                </FieldDescription>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
