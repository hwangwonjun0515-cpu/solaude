import type { ReactNode } from "react";

import { X } from "lucide-react";

import { cn } from "cn";

// 반투명 유리 패널 + 네온 블루 테두리
export const glass =
  "rounded-xl border border-sky-300/50 bg-gradient-to-br from-sky-500/15 via-slate-900/70 to-slate-950/80 text-slate-100 shadow-[0_0_22px_rgba(56,189,248,0.22),inset_0_0_18px_rgba(125,211,252,0.08)] backdrop-blur-md";

// 화면에 처음 나타날 때 차례로 올라오는 효과 (동작 줄이기 설정이면 생략)
export const appear = "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 motion-safe:duration-700 motion-safe:fill-mode-both";

export function Panel({ title, badge, className, children, delay = 0 }: { title: string; badge?: ReactNode; className?: string; children: ReactNode; delay?: number }) {
  return (
    <section aria-label={title} className={cn(glass, appear, "flex flex-col gap-2.5 p-4", className)} style={{ animationDelay: `${delay}ms` }}>
      <h2 className="flex items-center justify-between gap-2 border-b border-sky-300/20 pb-2 text-[11px] font-bold tracking-[0.2em] text-sky-300">
        {title}
        {badge}
      </h2>
      {children}
    </section>
  );
}

// 패널 제목 오른쪽의 X 버튼
export function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <button type="button" aria-label="창 닫기" onClick={onClose} className="-my-1 rounded-md p-1 text-slate-300 hover:bg-sky-500/20 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300">
      <X className="size-4" aria-hidden />
    </button>
  );
}

// 왼쪽 메뉴 한 칸의 모양
export function menuItemClass(active: boolean) {
  return cn(
    "flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-cyan-300",
    active
      ? "border-sky-300/70 bg-sky-500/25 text-white shadow-[0_0_14px_rgba(56,189,248,0.45)]"
      : "border-transparent text-slate-300 hover:border-sky-300/30 hover:bg-sky-500/10 hover:text-white",
  );
}
