import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AtSign, CodeXml, House, Mail, Moon, Sun, UserRound } from "lucide-react";

import { cn } from "cn";

import { api } from "@/api";
import {
  AwsLogo,
  CloudflareLogo,
  DockerLogo,
  GitHubLogo,
  KubernetesLogo,
  LangTailorLogo,
  NeonLogo,
  VercelLogo,
} from "@/components/dev-tool-icons";
import { InstagramIcon, XIcon, YoutubeIcon } from "@/components/social-icons";
import { Button } from "@/components/ui/button";
import { ContactDialog } from "./ContactDialog";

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
  "max-w-0 overflow-hidden text-sm font-medium whitespace-nowrap opacity-0 transition-all duration-300 ease-out group-hover:ml-1.5 group-hover:max-w-20 group-hover:opacity-100 motion-reduce:transition-none";

// 오른쪽 패널 개발도구 목록: 누르면 새 탭에서 각 공식 사이트로 이동
const devTools = [
  { label: "GitHub", logo: GitHubLogo, href: "https://github.com/hwangwonjun0515-cpu" },
  { label: "Cloudflare", logo: CloudflareLogo, href: "https://www.cloudflare.com/" },
  { label: "Vercel", logo: VercelLogo, href: "https://vercel.com/" },
  { label: "Neon", logo: NeonLogo, href: "https://neon.com/" },
  { label: "Docker", logo: DockerLogo, href: "https://www.docker.com/" },
  { label: "Kubernetes", logo: KubernetesLogo, href: "https://kubernetes.io/" },
  { label: "AWS", logo: AwsLogo, href: "https://aws.amazon.com/" },
  { label: "LangTailor", logo: LangTailorLogo, href: "https://langtailor.com/" },
];

// 개발도구 아이콘이 가운데 ↔ 위로 부드럽게 움직이게 하는 여백의 전환 효과
const panelMotion = "transition-[flex-grow] duration-500 ease-out motion-reduce:transition-none";

// 모든 화면의 공통 틀: 위 네비게이션 + 왼쪽 패널 + 가운데 화면(children) + 오른쪽 패널
export function Layout({
  email,
  onLogout,
  children,
}: {
  email: string | null;
  onLogout: () => void;
  children: ReactNode;
}) {
  const [devToolsOpen, setDevToolsOpen] = useState(false);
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

  const [dark, setDark] = useState(() => localStorage.getItem("theme") === "dark");
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  async function logout() {
    setLoggingOut(true);
    try {
      await api("/logout", {});
      onLogout();
    } catch (error) {
      alert(error instanceof Error ? error.message : "로그아웃 오류");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    // 1행: 네비게이션 / 2행: 좌우 패널과 가운데 화면 → 네비게이션 칸은 아래 패널 칸과 폭이 맞음
    // 좌우 패널은 스크롤하면 화면 위쪽으로 부드럽게 뒤따라옴 (아래 useEffect)
    <div className="grid min-h-svh grid-cols-1 gap-6 bg-background p-6 font-sans md:grid-cols-[7rem_1fr_7rem] md:grid-rows-[auto_1fr] md:p-8">
      <nav aria-label="사이트" className="grid grid-cols-1 gap-6 md:col-span-3 md:grid-cols-subgrid">
        {/* 홈 아이콘과 Solaude: 누르면 홈 화면으로 */}
        <a href="/" className="flex h-8 items-center gap-1.5 text-base md:justify-center font-semibold whitespace-nowrap">
          <House className="size-5" aria-hidden />
          Solaude
        </a>

        {/* 메인 글씨: 에이전트를 대표하는 중앙 상단 제목, 누르면 홈 화면으로 */}
        <h1 className="text-center text-3xl font-bold tracking-tight">
          <a href="/">Solaude</a>
        </h1>

        {/* 오른쪽 패널 위 칸: 로그인 전엔 로그인, 로그인 후엔 관리자·로그아웃 */}
        <div className="flex h-8 items-center justify-end gap-2 md:justify-center">
          {email ? (
            <>
              <Button asChild variant="outline" size="sm">
                <a href="/admin">관리자</a>
              </Button>
              <Button variant="outline" size="sm" onClick={logout} disabled={loggingOut}>
                {loggingOut ? "로그아웃 중…" : "로그아웃"}
              </Button>
            </>
          ) : (
            <>
              <UserRound className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              <Button asChild variant="outline" size="sm">
                <a href="/login">로그인</a>
              </Button>
            </>
          )}
          {/* 라이트 ↔ 다크 전환: 라이트일 때 달, 다크일 때 해 아이콘 */}
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={dark ? "라이트 모드로 바꾸기" : "다크 모드로 바꾸기"}
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun aria-hidden /> : <Moon aria-hidden />}
          </Button>
        </div>
      </nav>

      {/* 왼쪽 패널: 아이콘만 보이다가 아이콘에 마우스를 올리면 그 아이콘 이름만 부드럽게 펼쳐짐 */}
      <aside ref={leftPanel} className="hidden items-center justify-center rounded-lg border bg-card px-2 shadow-sm md:flex md:h-[calc(100svh-8rem)] md:self-start transition-transform duration-600 ease-out motion-reduce:transition-none">
        {/* 줄마다 가운데 정렬: 마우스를 올린 아이콘만 이름과 함께 살짝 옆으로 움직임 */}
        <div className="flex flex-col items-center gap-6">
          {/* 클릭하면 /titanic 화면으로 이동 (지금은 빈 화면) */}
          {/* 다른 아이콘처럼 평소엔 연하게, 마우스를 올리면 진하게 (img라 글자색 대신 투명도로 조절) */}
          <a
            href="/titanic"
            className="group flex items-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
          >
            <img src="/ship.svg" alt="타이타닉" className="size-7 opacity-55 transition-opacity group-hover:opacity-100 dark:invert" />
            <span className={revealLabel} aria-hidden>
              타이타닉
            </span>
          </a>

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
              <span className="flex size-7 items-center justify-center">
                <Icon className="size-5" />
              </span>
              <span className={revealLabel} aria-hidden>
                {label}
              </span>
            </a>
          ))}

          {/* 이메일: 누르면 메일 보내기 창이 열림 */}
          <ContactDialog>
            <button type="button" aria-label="이메일" className={sideItem}>
              <span className="flex size-7 items-center justify-center">
                <Mail className="size-5" />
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

      {/* 오른쪽 패널: 개발도구 아이콘을 누르면 아이콘이 위로 올라가고, 그 아래로 도구 목록이 차례로 펼쳐짐 */}
      <aside ref={rightPanel} className="hidden flex-col items-center rounded-lg border bg-card px-2 py-4 shadow-sm md:flex md:overflow-y-auto md:h-[calc(100svh-8rem)] md:self-start transition-transform duration-500 ease-out motion-reduce:transition-none">
        {/* 위 여백: 닫혀 있으면 늘어나 아이콘을 가운데에, 열리면 줄어들어 아이콘을 위로 올림 */}
        <div className={cn(panelMotion, devToolsOpen ? "grow-0" : "grow")} />
        <button
          type="button"
          aria-label="개발도구"
          aria-expanded={devToolsOpen}
          aria-controls="dev-tools"
          onClick={() => setDevToolsOpen(!devToolsOpen)}
          className={cn(sideItem, devToolsOpen && "bg-muted text-foreground")}
        >
          <span className="flex size-7 items-center justify-center">
            <CodeXml className="size-5" />
          </span>
          <span className={revealLabel} aria-hidden>
            개발도구
          </span>
        </button>

        {/* 목록: 높이가 0에서 내용 높이까지 부드럽게 늘어남 */}
        <div
          id="dev-tools"
          className={cn(
            "grid w-full transition-[grid-template-rows] duration-500 ease-out motion-reduce:transition-none",
            devToolsOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
          )}
          inert={!devToolsOpen}
        >
          <div className="overflow-hidden">
            <p className="mt-4 mb-2 px-1 text-xs text-muted-foreground">개발 도구</p>
            <ul className="flex flex-col gap-1">
              {devTools.map(({ label, logo: Logo, href }, index) => (
                <li
                  key={label}
                  // 항목마다 조금씩 늦게 나타나 위에서부터 차례로 펼쳐지는 느낌을 줌
                  style={{ transitionDelay: devToolsOpen ? `${index * 50}ms` : "0ms" }}
                  className={cn(
                    "transition-all duration-300 ease-out motion-reduce:transition-none",
                    devToolsOpen ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0",
                  )}
                >
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 rounded-md px-1 py-1.5 text-xs font-medium hover:bg-muted"
                  >
                    <Logo className="size-4 shrink-0" />
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        {/* 아래 여백: 항상 남는 공간을 채움 */}
        <div className="grow" />
      </aside>
    </div>
  );
}
