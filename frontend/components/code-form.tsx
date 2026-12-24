import { useState } from "react";
import type { SubmitEvent } from "react";

import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export type CodePurpose = "signup" | "reset";

const TEXT: Record<CodePurpose, { title: string; description: string }> = {
  signup: {
    title: "회원가입 · 첫 로그인",
    description: "이메일로 받은 인증코드로 본인 확인을 한 뒤 비밀번호를 정합니다.",
  },
  reset: {
    title: "비밀번호 찾기",
    description: "이메일로 받은 인증코드로 본인 확인을 한 뒤 비밀번호를 새로 정합니다.",
  },
};

// 회원가입·첫 로그인·비밀번호 찾기: 이메일 입력 → 메일로 받은 인증코드 입력
export function CodeForm({
  purpose,
  onVerified,
  onCancel,
}: {
  purpose: CodePurpose;
  onVerified: () => void;
  onCancel: () => void;
}) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError("");
    setPending(true);
    try {
      if (codeSent) {
        await api("/auth/code/verify", { email, code });
        onVerified();
      } else {
        await api("/auth/code", { email });
        setCodeSent(true);
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "요청을 처리하지 못했습니다.");
    } finally {
      setPending(false);
    }
  }

  function restart() {
    setCodeSent(false);
    setCode("");
    setError("");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>{TEXT[purpose].title}</h1>
        </CardTitle>
        <CardDescription>
          {codeSent ? `${email}(으)로 인증코드를 보냈습니다. 메일이 없으면 스팸함도 확인해 주세요.` : TEXT[purpose].description}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit}>
          <FieldGroup>
            {codeSent ? (
              <Field key="code">
                <FieldLabel htmlFor="code">인증코드</FieldLabel>
                <Input
                  id="code"
                  value={code}
                  onChange={(event) => setCode(event.target.value.trim())}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6,10}"
                  title="메일로 받은 숫자 인증코드"
                  autoFocus
                  required
                />
              </Field>
            ) : (
              <Field key="email">
                <FieldLabel htmlFor="email">이메일</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="username"
                  placeholder="m@gmail.com"
                  required
                />
              </Field>
            )}
            <FieldError>{error}</FieldError>
            <Field>
              <Button type="submit" disabled={pending}>
                {pending ? "처리 중…" : codeSent ? "확인" : "인증코드 받기"}
              </Button>
              {codeSent && (
                <Button type="button" variant="outline" onClick={restart} disabled={pending}>
                  이메일 다시 입력 · 코드 다시 받기
                </Button>
              )}
              <Button type="button" variant="link" onClick={onCancel} disabled={pending}>
                로그인으로 돌아가기
              </Button>
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
