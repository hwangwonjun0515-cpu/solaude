"use client";

import { useState } from "react";
import type { MouseEvent } from "react";
import { List, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// 목차: 묶음 제목과 그 아래 섹션. href가 있는 섹션만 이 페이지에 있다 (지금은 09 하나, href는 page.tsx의 section id)
const TOC: { title: string; items: { number: string; label: string; href?: string }[] }[] = [
  {
    title: "데이터 준비",
    items: [
      { number: "01", label: "데이터 수집" },
      { number: "02", label: "데이터 탐색" },
      { number: "03", label: "Geocoding API 실습 (선택)" },
    ],
  },
  {
    title: "데이터 분석 및 설계",
    items: [
      { number: "04", label: "데이터 진단 및 전처리" },
      { number: "05", label: "자치구별 지표 비교" },
      { number: "06", label: "프로젝트 아키텍처" },
    ],
  },
  {
    title: "최적화 및 시각화",
    items: [
      { number: "07", label: "추천 디자인 패턴" },
      { number: "08", label: "Strategy 패턴에 추가할 최적화 알고리즘" },
      { number: "09", label: "Folium 지도 시각화", href: "#folium-map" },
    ],
  },
];

// 오른쪽 위 "목차 보기/닫기": 누르면 3단 목차가 펼쳐지고, 있는 섹션을 고르면 그 섹션으로 스크롤
export function SeoulToc() {
  const [open, setOpen] = useState(false);

  function moveTo(event: MouseEvent<HTMLAnchorElement>, href: string) {
    event.preventDefault();
    document.getElementById(href.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.history.replaceState(null, "", href);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="seoul-toc">
          {open ? <X aria-hidden /> : <List aria-hidden />}
          {open ? "목차 닫기" : "목차 보기"}
        </Button>
      </div>

      {open && (
        <nav id="seoul-toc" aria-label="목차" className="grid gap-6 rounded-xl border bg-card p-5 sm:grid-cols-3">
          {TOC.map(({ title, items }) => (
            <div key={title}>
              <p className="mb-2 text-sm font-semibold">{title}</p>
              <ul className="flex flex-col gap-1">
                {items.map(({ number, label, href }) => {
                  const itemClass = "flex gap-3 rounded-full px-3 py-1.5 text-sm";
                  return (
                    <li key={number}>
                      {href ? (
                        <a
                          href={href}
                          onClick={(event) => moveTo(event, href)}
                          className={cn(itemClass, "bg-muted font-semibold hover:bg-muted/70")}
                        >
                          <span>{number}</span>
                          {label}
                        </a>
                      ) : (
                        // 아직 이 페이지에 없는 섹션: 목록에만 보이고 누를 수 없다
                        <span className={cn(itemClass, "text-muted-foreground")}>
                          <span>{number}</span>
                          {label}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      )}
    </div>
  );
}
