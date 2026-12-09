"use client";

import { useRef, useState } from "react";
import type { ReactNode, SubmitEvent } from "react";
import { Check, Copy, FileText, House, Paperclip, X } from "lucide-react";

import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const CONTACT_EMAIL = "hwangwonjun0515@gmail.com";
const MAX_FILES = 3;
const MAX_FILE_MB = 5;
const DOCUMENT_TYPES = ".pdf,.txt,.doc,.docx,.hwp,.hwpx";

// 파일을 백엔드로 보낼 수 있게 base64 글자로 바꾼다
function toBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(new Error(`${file.name} 파일을 읽지 못했습니다.`));
    reader.readAsDataURL(file);
  });
}

export function ContactDialog({ children }: { children: ReactNode }) {
  const [files, setFiles] = useState<File[]>([]);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const imageInput = useRef<HTMLInputElement>(null);
  const documentInput = useRef<HTMLInputElement>(null);

  async function copyEmail() {
    await navigator.clipboard.writeText(CONTACT_EMAIL);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function addFiles(list: FileList | null) {
    const picked = Array.from(list ?? []);
    setError("");
    if (picked.some((file) => file.size > MAX_FILE_MB * 1024 * 1024)) {
      setError(`첨부파일은 하나에 ${MAX_FILE_MB}MB까지 보낼 수 있어요.`);
      return;
    }
    if (files.length + picked.length > MAX_FILES) {
      setError(`첨부파일은 최대 ${MAX_FILES}개까지 보낼 수 있어요.`);
      return;
    }
    setFiles([...files, ...picked]);
  }

  async function send(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    setError("");
    setSent(false);
    setPending(true);
    try {
      const attachments = await Promise.all(
        files.map(async (file) => ({ name: file.name, data: await toBase64(file) })),
      );
      await api("/contact", {
        reply_to: fields.get("reply_to"),
        content: fields.get("content"),
        attachments,
      });
      form.reset();
      setFiles([]);
      setSent(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : "메일을 보내지 못했습니다.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="font-sans sm:max-w-xl">
        <DialogHeader className="flex-row items-center gap-3 text-left">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border">
            <House className="size-5" aria-hidden />
          </span>
          <div className="flex flex-col gap-1">
            <DialogTitle>메일 보내기</DialogTitle>
            <DialogDescription>아래에서 바로 보내거나, 본인 메일함에서 직접 발송하셔도 됩니다.</DialogDescription>
          </div>
        </DialogHeader>

        {/* 받는 사람: 클릭하면 주소 복사 */}
        <section className="flex flex-col gap-2 rounded-lg border bg-muted p-4">
          <p className="text-xs text-muted-foreground">받는 사람 · 클릭하면 메일 주소가 복사됩니다</p>
          <button
            type="button"
            onClick={copyEmail}
            className="flex w-fit items-center gap-2 rounded-sm font-semibold underline underline-offset-4"
          >
            {CONTACT_EMAIL}
            {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            <span className="sr-only">{copied ? "복사했어요" : "주소 복사"}</span>
          </button>
          <p className="text-xs text-muted-foreground">
            메일 주소를 복사해 본인 메일함에서 발송하셔도 됩니다. 아래 양식을 이용하면 바로 전송됩니다.
          </p>
        </section>

        <form onSubmit={send}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="reply_to">회신받을 이메일</FieldLabel>
              <Input id="reply_to" name="reply_to" type="email" placeholder="you@example.com" required />
            </Field>
            <Field>
              <FieldLabel htmlFor="content">내용</FieldLabel>
              <Textarea
                id="content"
                name="content"
                placeholder="전달할 내용을 입력하세요"
                maxLength={5000}
                className="min-h-32"
                required
              />
            </Field>
            <Field>
              <FieldDescription>
                첨부파일 (선택, 최대 {MAX_FILES}개) — 이미지 또는 PDF/TXT/DOC/HWP 첨부 가능
              </FieldDescription>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => imageInput.current?.click()}>
                  <Paperclip aria-hidden />
                  이미지 선택
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => documentInput.current?.click()}>
                  <FileText aria-hidden />
                  파일 선택
                </Button>
                {/* 실제 파일 고르기 창은 숨겨 두고 위 버튼으로 연다 */}
                <input
                  ref={imageInput}
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(event) => {
                    addFiles(event.target.files);
                    event.target.value = "";
                  }}
                />
                <input
                  ref={documentInput}
                  type="file"
                  accept={DOCUMENT_TYPES}
                  multiple
                  hidden
                  onChange={(event) => {
                    addFiles(event.target.files);
                    event.target.value = "";
                  }}
                />
              </div>
              {files.length > 0 && (
                <ul className="flex flex-col gap-1 text-sm">
                  {files.map((file, index) => (
                    <li key={`${file.name}-${index}`} className="flex items-center gap-2">
                      <span className="truncate">{file.name}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`${file.name} 빼기`}
                        onClick={() => setFiles(files.filter((_, i) => i !== index))}
                      >
                        <X aria-hidden />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </Field>
            <FieldError>{error}</FieldError>
            <div className="flex items-center justify-end gap-3">
              {sent && (
                <p role="status" className="text-sm text-muted-foreground">
                  메일을 보냈어요.
                </p>
              )}
              <Button type="submit" disabled={pending}>
                {pending ? "보내는 중…" : "보내기"}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}
