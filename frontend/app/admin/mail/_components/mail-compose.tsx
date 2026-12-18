"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import type { MailDraft } from "@/lib/mail-api";

const EMPTY: MailDraft = { to: "", subject: "", content: "" };

export function MailCompose() {
  const [draft, setDraft] = useState<MailDraft>(EMPTY);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  function update(key: keyof MailDraft, value: string) {
    setDraft((items) => ({ ...items, [key]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setResult(null);
    try {
      await api("/admin/mail/send", draft);
      setResult({ ok: true, message: `${draft.to} 님에게 메일을 보냈습니다.` });
      setDraft(EMPTY);
    } catch (error) {
      setResult({ ok: false, message: error instanceof Error ? error.message : "메일을 보내지 못했습니다." });
    } finally {
      setPending(false);
    }
  }

  return (
    <form aria-label="메일 쓰기" onSubmit={submit} className="flex flex-col gap-4 rounded-lg border p-4 md:p-6">
      <div className="flex flex-col gap-2">
        <Label htmlFor="mail-to">받는 사람</Label>
        <Input id="mail-to" type="email" required maxLength={254} placeholder="name@example.com" value={draft.to} onChange={(event) => update("to", event.target.value)} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="mail-subject">제목</Label>
        <Input id="mail-subject" required maxLength={200} value={draft.subject} onChange={(event) => update("subject", event.target.value)} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="mail-content">내용</Label>
        <Textarea id="mail-content" required maxLength={20000} className="min-h-64" value={draft.content} onChange={(event) => update("content", event.target.value)} />
      </div>

      <div className="flex items-center justify-end gap-3">
        <p role="status" className={result?.ok === false ? "mr-auto text-sm text-destructive" : "mr-auto text-sm text-muted-foreground"}>
          {result?.message}
        </p>
        <Button type="submit" disabled={pending}>
          <Send aria-hidden />
          {pending ? "보내는 중..." : "보내기"}
        </Button>
      </div>
    </form>
  );
}
