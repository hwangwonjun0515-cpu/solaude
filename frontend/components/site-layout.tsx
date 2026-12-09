"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AtSign, CodeXml, House, Mail, Moon, Search, Sun, UserRound } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { cn } from "cn";

import { api } from "@/lib/api";
import {
  AwsLogo,
  CloudflareLogo,
  DockerLogo,
  GitHubLogo,
  KubernetesLogo,
  LangTailorLogo,
  NeonLogo,
  NextjsLogo,
  VercelLogo,
} from "@/components/dev-tool-icons";
import { InstagramIcon, XIcon, YoutubeIcon } from "@/components/social-icons";
import { Button } from "@/components/ui/button";
import { ContactDialog } from "@/components/contact-dialog";
import { useAuthStore } from "@/stores/auth-store";

const socialLinks = [
  { label: "유튜브", icon: YoutubeIcon, href: "https://www.youtube.com/@황원준-z9b" },
  { label: "인스타그램", icon: InstagramIcon, href: "https://www.instagram.com/solaude_/" },
  { label: "스레드", icon: AtSign, href: "https://www.threads.com/" },
  { label: "X", icon: XIcon, href: "https://x.com/" },
];

// 왼쪽 패널 아이콘 공통 모양: 평소엔 연하게, 마우스를 올리면 진하게
const sideItem = "group flex items-center rounded-md text-muted-foreground transition-colors hover:text-foreground";

// 아이콘에 마우스를 올리면 그 아이콘 옆 이름만 부드럽게 펼쳐지는 효과 (모든 아이콘 공통)
const revealLabel =
  "max-w-0 overflow-hidden text-lg font-medium whitespace-nowrap opacity-0 transition-all duration-300 ease-out group-hover:ml-1.5 group-hover:max-w-28 group-hover:opacity-100 motion-reduce:transition-none";

type MenuItem = { label: string; logo: ReactNode; href: string; external?: boolean };

// 오른쪽 패널 개발도구 목록: 누르면 새 탭에서 각 공식 사이트로 이동
const devTools: MenuItem[] = [
  { label: "GitHub", logo: <GitHubLogo className="size-6 shrink-0" />, href: "https://github.com/hwangwonjun0515-cpu" },
  { label: "Cloudflare", logo: <CloudflareLogo className="size-6 shrink-0" />, href: "https://www.cloudflare.com/" },
  { label: "Vercel", logo: <VercelLogo className="size-6 shrink-0" />, href: "https://vercel.com/" },
  { label: "Next.js", logo: <NextjsLogo className="size-6 shrink-0" />, href: "https://nextjs.org/" },
  { label: "Neon", logo: <NeonLogo className="size-6 shrink-0" />, href: "https://neon.com/" },
  { label: "Docker", logo: <DockerLogo className="size-6 shrink-0" />, href: "https://www.docker.com/" },
  { label: "Kubernetes", logo: <KubernetesLogo className="size-6 shrink-0" />, href: "https://kubernetes.io/" },
  { label: "AWS", logo: <AwsLogo className="size-6 shrink-0" />, href: "https://aws.amazon.com/" },
  { label: "LangTailor", logo: <LangTailorLogo className="size-6 shrink-0" />, href: "https://langtailor.com/" },
].map((tool) => ({ ...tool, external: true }));

// 오른쪽 패널 해석 목록: 누르면 사이트 안의 각 화면으로 이동
// 배 아이콘은 검은 선이라 다크 모드에서 뒤집고, 사주풀이 인장은 색이 정해진 배지라 그대로 둠
const interpretations: MenuItem[] = [
  { label: "타이타닉", logo: <Image src="/ship.svg" alt="" width={24} height={24} className="size-6 shrink-0 dark:invert" />, href: "/titanic" },
  { label: "사주풀이", logo: <Image src="/saju-seal.svg" alt="" width={24} height={24} className="size-6 shrink-0" />, href: "#" }, // 화면이 생기면 주소를 넣음
];

// 아이콘이 가운데 ↔ 위로 부드럽게 움직이게 하는 여백의 전환 효과
const panelMotion = "transition-[flex-grow] duration-500 ease-out motion-reduce:transition-none";

// 오른쪽 패널 메뉴 하나: 아이콘을 누르면 그 아래로 목록이 차례로 펼쳐짐 (개발도구·해석 공통)
function PanelMenu({
  id,
  label,
  icon,
  items,
  open,
  onToggle,
}: {
  id: string;
  label: string;
  icon: ReactNode;
  items: MenuItem[];
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <>
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        onClick={onToggle}
        className={cn(sideItem, open && "bg-muted text-foreground")}
      >
        <span className="flex size-10 items-center justify-center">{icon}</span>
        <span className={revealLabel} aria-hidden>
          {label}
        </span>
      </button>

      {/* 목록: 높이가 0에서 내용 높이까지 부드럽게 늘어남 */}
      <div
        id={id}
        className={cn(
          "grid w-full transition-[grid-template-rows] duration-500 ease-out motion-reduce:transition-none",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
        inert={!open}
      >
        <div className="overflow-hidden">
          <p className="mt-4 mb-2 px-1 text-base text-muted-foreground">{label}</p>
          <ul className="flex flex-col gap-1">
            {items.map(({ label, logo, href, external }, index) => (
              <li
                key={label}
                // 항목마다 조금씩 늦게 나타나 위에서부터 차례로 펼쳐지는 느낌을 줌
                style={{ transitionDelay: open ? `${index * 50}ms` : "0ms" }}
                className={cn(
                  "transition-all duration-300 ease-out motion-reduce:transition-none",
                  open ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0",
                )}
              >
                <Link
                  href={href}
                  {...(external && { target: "_blank", rel: "noopener noreferrer" })}
                  // href="#"은 아직 화면이 없는 자리표시 링크: 눌러도 주소를 바꾸지 않음
                  onClick={href === "#" ? (event) => event.preventDefault() : undefined}
                  className="flex items-center gap-3 rounded-md px-1 py-1.5 text-base font-medium hover:bg-muted"
                >
                  {logo}
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}

// 모든 화면의 공통 틀: 위 네비게이션 + 왼쪽 패널 + 가운데 화면(children) + 오른쪽 패널
export function SiteLayout({ children }: { children: ReactNode }) {
  const email = useAuthStore((state) => state.email);
  const setEmail = useAuthStore((state) => state.setEmail);
  const router = useRouter();
  // 오른쪽 패널에서 펼친 메뉴: 한 번에 하나만 펼침 (null이면 모두 접힘)
  const [openMenu, setOpenMenu] = useState<"devTools" | "interpret" | null>(null);
  const toggleMenu = (menu: "devTools" | "interpret") => setOpenMenu(openMenu === menu ? null : menu);
  const [loggingOut, setLoggingOut] = useState(false);
  // 화면 모드: 기본은 라이트, 고른 모드는 브라우저에 기억해 다음 방문에도 유지
  const leftPanel = useRef<HTMLElement>(null);
  const rightPanel = useRef<HTMLElement>(null);

  // 스크롤하면 좌우 패널이 화면 위쪽(여백 32px)으로 따라옴: 위치만 바로 정하고,
  // 실제 움직임은 CSS 전환(0.7초)이 맡아 부드럽게 뒤따라오는 느낌을 줌
  useEffect(() => {
    const GAP = 32; // 바깥 여백(md:p-8)과 같은 값
    function follow() {
      for (const panel of [leftPanel.current, rightPanel.current]) {
        const area = panel?.parentElement;
        if (!panel || !area || !panel.offsetParent) continue; // 좁은 화면에서 숨겨진 패널은 건너뜀
        // 원래 자리에서 얼마나 내려가야 하는지 (페이지 맨 아래 여백을 넘지는 않게)
        const wanted = window.scrollY - (panel.offsetTop - GAP);
        const max = area.offsetTop + area.offsetHeight - GAP - panel.offsetTop - panel.offsetHeight;
        panel.style.transform = `translateY(${Math.max(0, Math.min(wanted, max))}px)`;
      }
    }
    follow();
    window.addEventListener("scroll", follow, { passive: true });
    // 창 크기나 화면 이동으로 페이지 길이가 바뀔 때도 다시 계산
    const resize = new ResizeObserver(follow);
    if (leftPanel.current?.parentElement) resize.observe(leftPanel.current.parentElement);
    return () => {
      window.removeEventListener("scroll", follow);
      resize.disconnect();
    };
  }, []);

  // 처음 모드는 app/layout.tsx의 스크립트가 <html>에 붙여 둔 dark 표시가 정함
  // 누를 때마다 그 표시를 뒤집고 기억해 둠 (아이콘은 아래에서 CSS dark: 로 바뀜)
  function toggleDark() {
    const dark = document.documentElement.classList.toggle("dark");
    localStorage.setItem("theme", dark ? "dark" : "light");
  }

  async function logout() {
    setLoggingOut(true);
    try {
      await api("/logout", {});
      router.replace("/");
      setEmail(null);
    } catch (error) {
      alert(error instanceof Error ? error.message : "로그아웃 오류");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    // 1행: 네비게이션 / 2행: 좌우 패널과 가운데 화면 → 네비게이션 칸은 아래 패널 칸과 폭이 맞음
    // 좌우 패널은 스크롤하면 화면 위쪽으로 부드럽게 뒤따라옴 (아래 useEffect)
    <div className="grid min-h-svh grid-cols-1 gap-6 bg-background p-6 font-sans md:grid-cols-[10rem_1fr_10rem] md:grid-rows-[auto_1fr] md:p-8">
      <nav aria-label="사이트" className="grid grid-cols-1 gap-6 md:col-span-3 md:grid-cols-subgrid">
        {/* 홈 아이콘과 Solaude: 누르면 홈 화면으로 */}
        <Link href="/" className="flex h-8 items-center gap-1.5 text-base md:justify-center font-semibold whitespace-nowrap">
          <House className="size-5" aria-hidden />
          Solaude
        </Link>

        {/* 메인 글씨: 에이전트를 대표하는 중앙 상단 제목, 누르면 홈 화면으로 */}
        <h1 className="text-center text-3xl font-bold tracking-tight">
          <Link href="/">Solaude</Link>
        </h1>

        {/* 오른쪽 패널 위 칸: 로그인 전엔 로그인, 로그인 후엔 관리자·로그아웃 */}
        <div className="flex h-8 items-center justify-end gap-2 md:justify-center">
          {email ? (
            <>
              <Button asChild variant="outline" size="sm">
                <Link href="/admin">관리자</Link>
              </Button>
              <Button variant="outline" size="sm" onClick={logout} disabled={loggingOut}>
                {loggingOut ? "로그아웃 중…" : "로그아웃"}
              </Button>
            </>
          ) : (
            <>
              <UserRound className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              <Button asChild variant="outline" size="sm">
                <Link href="/login">로그인</Link>
              </Button>
            </>
          )}
          {/* 라이트 ↔ 다크 전환: 라이트일 때 달, 다크일 때 해 아이콘 */}
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="라이트·다크 모드 바꾸기"
            onClick={toggleDark}
          >
            <Moon className="dark:hidden" aria-hidden />
            <Sun className="hidden dark:block" aria-hidden />
          </Button>
        </div>
      </nav>

      {/* 왼쪽 패널: 아이콘만 보이다가 아이콘에 마우스를 올리면 그 아이콘 이름만 부드럽게 펼쳐짐 */}
      <aside ref={leftPanel} className="hidden items-center justify-center px-2 md:flex md:h-[calc(100svh-8rem)] md:self-start transition-transform duration-600 ease-out motion-reduce:transition-none">
        {/* 줄마다 가운데 정렬: 마우스를 올린 아이콘만 이름과 함께 살짝 옆으로 움직임 */}
        <div className="flex flex-col items-center gap-6">
          {/* 소셜 아이콘: 새 탭에서 각 사이트로 이동 */}
          {socialLinks.map(({ label, icon: Icon, href }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              className={sideItem}
            >
              {/* 배 아이콘(28px)과 가운데가 맞도록 같은 크기 칸에 넣음 */}
              <span className="flex size-10 items-center justify-center">
                <Icon className="size-7" />
              </span>
              <span className={revealLabel} aria-hidden>
                {label}
              </span>
            </a>
          ))}

          {/* 이메일: 누르면 메일 보내기 창이 열림 */}
          <ContactDialog>
            <button type="button" aria-label="이메일" className={sideItem}>
              <span className="flex size-10 items-center justify-center">
                <Mail className="size-7" />
              </span>
              <span className={revealLabel} aria-hidden>
                이메일
              </span>
            </button>
          </ContactDialog>
        </div>
      </aside>

      {/* 가운데: 주소에 따라 바뀌는 화면 */}
      <div className="flex min-w-0 flex-col">{children}</div>

      {/* 오른쪽 패널: 개발도구·해석 중 누른 메뉴가 맨 위로 올라가 그 아래로 목록이 펼쳐지고, 다른 메뉴는 접힘 */}
      <aside ref={rightPanel} className="hidden flex-col items-center px-2 py-4 md:flex md:overflow-y-auto md:h-[calc(100svh-8rem)] md:self-start transition-transform duration-500 ease-out motion-reduce:transition-none">
        {/* 위 여백: 닫혀 있으면 늘어나 아이콘을 가운데에, 열리면 줄어들어 아이콘을 위로 올림 */}
        <div className={cn(panelMotion, openMenu ? "grow-0" : "grow")} />
        {/* 펼친 메뉴는 order-first로 맨 위에 놓임 */}
        <div className="flex w-full flex-col items-center gap-6">
          <div className={cn("flex w-full flex-col items-center", openMenu === "devTools" && "order-first")}>
            <PanelMenu
              id="dev-tools"
              label="개발도구"
              icon={<CodeXml className="size-7" />}
              items={devTools}
              open={openMenu === "devTools"}
              onToggle={() => toggleMenu("devTools")}
            />
          </div>
          <div className={cn("flex w-full flex-col items-center", openMenu === "interpret" && "order-first")}>
            <PanelMenu
              id="interpretations"
              label="해석"
              icon={<Search className="size-7" />}
              items={interpretations}
              open={openMenu === "interpret"}
              onToggle={() => toggleMenu("interpret")}
            />
          </div>
        </div>
        {/* 아래 여백: 항상 남는 공간을 채움 */}
        <div className="grow" />
      </aside>
    </div>
  );
}
