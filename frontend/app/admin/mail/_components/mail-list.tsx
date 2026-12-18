"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Paperclip } from "lucide-react";

import { cn } from "cn";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { MailDetail, MailPage } from "@/lib/mail-api";

const PAGE_BLOCK = 10; // 페이지 번호는 10개씩 묶어서 보여 준다

type Loaded = { page: number; data: MailPage } | { page: number; error: string };
type DetailState = MailDetail | { error: string };

// "이름 <주소>" 에서 이름만 보여 주고, 이름이 없으면 주소를 그대로 보여 준다
function senderName(sender: string) {
  const match = sender.match(/^"?(.*?)"?\s*<(.+)>$/);
  return match ? match[1] || match[2] : sender;
}

function formatDate(iso: string) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) {
  const blockStart = Math.floor((page - 1) / PAGE_BLOCK) * PAGE_BLOCK + 1;
  const blockEnd = Math.min(blockStart + PAGE_BLOCK - 1, totalPages);
  const pages = Array.from({ length: blockEnd - blockStart + 1 }, (_, index) => blockStart + index);

  return (
    <nav aria-label="메일 목록 페이지" className="flex flex-wrap items-center justify-center gap-1">
      <Button variant="ghost" size="icon" aria-label="첫 페이지" disabled={page === 1} onClick={() => onChange(1)}>
        <ChevronsLeft />
      </Button>
      <Button variant="ghost" size="icon" aria-label="이전 10페이지" disabled={blockStart === 1} onClick={() => onChange(blockStart - 1)}>
        <ChevronLeft />
      </Button>
      {pages.map((number) => (
        <Button
          key={number}
          variant={number === page ? "default" : "ghost"}
          size="icon"
          aria-current={number === page ? "page" : undefined}
          className="tabular-nums"
          onClick={() => onChange(number)}
        >
          {number}
        </Button>
      ))}
      <Button variant="ghost" size="icon" aria-label="다음 10페이지" disabled={blockEnd === totalPages} onClick={() => onChange(blockEnd + 1)}>
        <ChevronRight />
      </Button>
      <Button variant="ghost" size="icon" aria-label="마지막 페이지" disabled={page === totalPages} onClick={() => onChange(totalPages)}>
        <ChevronsRight />
      </Button>
    </nav>
  );
}

export function MailList() {
  const [page, setPage] = useState(1);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [open, setOpen] = useState("");
  const [details, setDetails] = useState<Record<string, DetailState>>({});

  useEffect(() => {
    api<MailPage>(`/admin/mail?page=${page}`).then(
      (data) => setLoaded({ page, data }),
      (error: Error) => setLoaded({ page, error: error.message }),
    );
  }, [page]);

  function changePage(next: number) {
    setOpen("");
    setPage(next);
  }

  // 펼칠 때 처음 한 번만 본문을 불러온다
  function toggle(uid: string) {
    setOpen(uid);
    if (!uid || details[uid]) return;
    api<MailDetail>(`/admin/mail/${uid}`).then(
      (detail) => setDetails((items) => ({ ...items, [uid]: detail })),
      (error: Error) => setDetails((items) => ({ ...items, [uid]: { error: error.message } })),
    );
  }

  const loading = !loaded || loaded.page !== page;

  if (loaded && "error" in loaded && !loading) {
    return (
      <p role="alert" className="rounded-lg border border-destructive/40 p-6 text-center text-sm text-destructive">
        {loaded.error}
      </p>
    );
  }

  const data = loaded && "data" in loaded ? loaded.data : null;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1;

  return (
    <section aria-label="메일 목록" aria-busy={loading} className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        받은편지함 {data ? `${data.total.toLocaleString("ko-KR")}통 · ${page} / ${totalPages} 페이지` : "불러오는 중..."}
      </p>

      <div className={cn("rounded-lg border px-4 transition-opacity", loading && "opacity-50")}>
        {data && data.mails.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">메일이 없습니다.</p>}
        <Accordion type="single" collapsible value={open} onValueChange={toggle}>
          {data?.mails.map((mail) => {
            const detail = details[mail.uid];
            return (
              <AccordionItem key={mail.uid} value={mail.uid}>
                <AccordionTrigger className="px-2">
                  <span className="grid min-w-0 flex-1 gap-1 sm:grid-cols-[12rem_1fr_auto] sm:items-center sm:gap-4">
                    <span className="truncate font-semibold">{senderName(mail.sender)}</span>
                    <span className="truncate font-normal">{mail.subject}</span>
                    <span className="text-xs font-normal text-muted-foreground tabular-nums">{formatDate(mail.date)}</span>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="px-2">
                  {!detail && <p className="text-muted-foreground">본문을 불러오는 중...</p>}
                  {detail && "error" in detail && (
                    <p role="alert" className="text-destructive">
                      {detail.error}
                    </p>
                  )}
                  {detail && "content" in detail && (
                    <div className="flex flex-col gap-3 rounded-md bg-muted/40 p-4">
                      <dl className="grid grid-cols-[4rem_1fr] gap-x-2 gap-y-1 text-xs text-muted-foreground">
                        <dt>보낸 사람</dt>
                        <dd className="break-all">{detail.sender}</dd>
                        <dt>받는 사람</dt>
                        <dd className="break-all">{detail.to}</dd>
                      </dl>
                      <p className="leading-relaxed break-words whitespace-pre-wrap">{detail.content || "(본문 없음)"}</p>
                      {detail.attachments.length > 0 && (
                        <ul className="flex flex-wrap gap-2 text-xs">
                          {detail.attachments.map((name, index) => (
                            <li key={`${name}-${index}`} className="flex items-center gap-1 rounded-md border bg-background px-2 py-1">
                              <Paperclip className="size-3" aria-hidden />
                              {name}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </div>

      {data && data.total > 0 && <Pagination page={page} totalPages={totalPages} onChange={changePage} />}
    </section>
  );
}
