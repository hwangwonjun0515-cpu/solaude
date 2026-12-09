import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Geist } from "next/font/google";

import { AppShell } from "@/components/app-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: "Solaude",
};

// Geist 글꼴: Next.js가 빌드할 때 내려받아 우리 서버에서 함께 제공 (globals.css의 --font-sans가 이 변수를 씀)
const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });

// 다크 모드를 고른 사람은 화면이 그려지기 전에 dark를 붙여, 처음에 흰 화면이 번쩍이지 않게 함
const themeScript = `try{if(localStorage.getItem("theme")==="dark")document.documentElement.classList.add("dark")}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // 위 스크립트가 서버가 만든 html에 dark를 더하므로, 그 차이로 경고가 나지 않게 함
    <html lang="ko" className={geist.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
