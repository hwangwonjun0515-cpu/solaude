"use client";

import { useState } from "react";
import type { MouseEvent } from "react";
import { List } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

// 목차: 묶음 제목과 그 아래 섹션 (href는 page.tsx의 section id)
const TOC = [
  {
    title: "데이터 준비",
    items: [
      { number: "01", label: "데이터 탐색", href: "#explore" },
      { number: "02", label: "데이터 진단 및 전처리", href: "#preprocess" },
      { number: "03", label: "전처리 결과 (적용 후)", href: "#preprocess-result" },
    ],
  },
  {
    title: "모델 학습과 예측",
    items: [
      { number: "04", label: "모델 학습", href: "#train" },
      { number: "05", label: "생존 예측", href: "#predict" },
    ],
  },
];

// 오른쪽 위 "목차 보기": 누르면 섹션 목록이 열리고, 고르면 그 섹션으로 스크롤
export function TocButton() {
  const [open, setOpen] = useState(false);

  // 섹션으로 부드럽게 스크롤하고 주소창에 #섹션을 남김
  function moveTo(event: MouseEvent<HTMLAnchorElement>, href: string) {
    event.preventDefault();
    setOpen(false);
    document.getElementById(href.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.history.replaceState(null, "", href);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button size="sm">
          <List aria-hidden />
          목차 보기
        </Button>
      </PopoverTrigger>
      {/* 닫힐 때 초점을 "목차 보기" 버튼으로 되돌리면 브라우저가 맨 위로 다시 스크롤해서 이동이 취소됨 → 되돌리지 않음 */}
      <PopoverContent align="end" className="w-64" onCloseAutoFocus={(event) => event.preventDefault()}>
        <nav aria-label="목차" className="flex flex-col gap-3">
          {TOC.map(({ title, items }) => (
            <div key={title}>
              <p className="mb-1 text-xs font-semibold text-muted-foreground">{title}</p>
              <ul className="flex flex-col">
                {items.map(({ number, label, href }) => (
                  <li key={href}>
                    <a
                      href={href}
                      onClick={(event) => moveTo(event, href)}
                      className="flex gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted"
                    >
                      <span className="text-muted-foreground">{number}</span>
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </PopoverContent>
    </Popover>
  );
}
