"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { Cctv, FileSpreadsheet, Grid2x2, LockKeyhole } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type LauncherItem = { label: string; logo: ReactNode; href: string };

// 런처에 보여 줄 바로가기: 로그인 → 타이타닉 → 사주풀이 → 피처작업 → seoul 순서
const launcherItems: LauncherItem[] = [
  { label: "로그인", logo: <LockKeyhole className="size-8 text-blue-600 dark:text-blue-400" aria-hidden />, href: "/login" },
  { label: "타이타닉", logo: <Image src="/ship.svg" alt="" width={32} height={32} className="size-8 dark:invert" />, href: "/titanic" },
  { label: "사주풀이", logo: <Image src="/persona-seal.svg" alt="" width={32} height={32} className="size-8" />, href: "#" }, // 화면이 생기면 주소를 넣음
  { label: "피처작업", logo: <FileSpreadsheet className="size-8 text-green-600 dark:text-green-400" aria-hidden />, href: "/feature" },
  { label: "seoul", logo: <Cctv className="size-8 text-red-600 dark:text-red-400" aria-hidden />, href: "/seoul-cctv" },
];

// 네비게이션 오른쪽 위 격자 아이콘: 누르면 바로가기 카드가 아래로 열림
export function AppLauncher() {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon-lg" aria-label="바로가기">
          <Grid2x2 className="size-6" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-auto rounded-2xl p-3">
        <ul className="grid grid-cols-3 gap-1">
          {launcherItems.map(({ label, logo, href }) => (
            <li key={label}>
              <Link
                href={href}
                // 바로가기를 누르면 카드를 닫음, href="#"은 아직 화면이 없어 주소를 바꾸지 않음
                onClick={(event) => {
                  if (href === "#") event.preventDefault();
                  setOpen(false);
                }}
                className="flex w-24 flex-col items-center gap-2 rounded-xl px-2 py-3 text-sm font-medium hover:bg-muted"
              >
                {logo}
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
