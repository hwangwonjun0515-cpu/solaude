"use client";

import { useEffect, useState } from "react";
import { ChevronUp } from "lucide-react";

import { cn } from "cn";

// 이만큼(px) 내려가면 버튼이 나타남
const SHOW_AFTER = 400;

// 오른쪽 아래 "맨 위로" 버튼: 페이지를 내리면 나타나고, 누르면 맨 위로 부드럽게 올라감
export function ScrollToTopButton() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    function update() {
      setIsVisible(window.scrollY > SHOW_AFTER);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <button
      type="button"
      aria-label="맨 위로"
      // 안 보일 때는 키보드 이동(Tab)에서도 빠지게 함
      tabIndex={isVisible ? 0 : -1}
      aria-hidden={!isVisible}
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={cn(
        "fixed right-6 bottom-6 z-50 flex size-12 items-center justify-center rounded-full border bg-background text-foreground shadow-lg transition-all duration-300 hover:bg-muted motion-reduce:transition-none",
        isVisible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0",
      )}
    >
      <ChevronUp className="size-6" aria-hidden />
    </button>
  );
}
