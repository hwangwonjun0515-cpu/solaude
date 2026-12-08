import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { api } from "./api";
import { LoginForm } from "@/components/login-form";
import { Button } from "@/components/ui/button";
import { Admin } from "./admin/Admin";
import { Home } from "./Home";
import { Layout } from "./Layout";
import { Titanic } from "./Titanic";
import "./index.css";
import "./style.css";

// 주소 경로(/login, /titanic 등)로 화면을 고른다 → 주소에 #이 붙지 않고, 브라우저 뒤로가기도 동작
function usePath() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const update = () => setPath(window.location.pathname);
    window.addEventListener("popstate", update);
    return () => window.removeEventListener("popstate", update);
  }, []);
  return path;
}

function navigate(path: string, replace = false) {
  history[replace ? "replaceState" : "pushState"](null, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

// 사이트 안 링크는 페이지를 새로 불러오지 않고 주소 경로만 바꾼다
document.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = (event.target as Element).closest("a");
  if (!link || link.target || link.origin !== window.location.origin) return;
  event.preventDefault();
  // href="#"은 아직 기능 없는 자리표시 링크: 주소를 바꾸지 않는다
  if (link.getAttribute("href") === "#") return;
  navigate(link.pathname);
});

function App() {
  const [email, setEmail] = useState<string | null | undefined>(undefined);
  const path = usePath();
  useEffect(() => {
    api<{ email: string }>("/me").then((user) => setEmail(user.email), () => setEmail(null));
  }, []);

  // /login과 /admin은 로그인 여부에 따라 서로 바꿔 보여 준다 (관리자 권한 검사는 나중에 서버에서)
  const account = path === "/login" || path === "/admin";
  useEffect(() => {
    if (email === undefined || !account) return;
    const target = email ? "/admin" : "/login";
    if (path !== target) navigate(target, true);
  }, [email, path, account]);

  if (email === undefined) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-background p-6 font-sans">
        <p role="status">로그인 상태 확인 중…</p>
      </main>
    );
  }

  let page;
  if (account && email) {
    page = <Admin />;
  } else if (account) {
    page = (
      <main className="flex flex-1 items-center justify-center">
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Button asChild variant="link" className="self-start px-0">
            <a href="/">← 메인으로</a>
          </Button>
          <LoginForm
            onLogin={(user) => {
              navigate("/admin", true);
              setEmail(user);
            }}
          />
        </div>
      </main>
    );
  } else if (path === "/titanic") {
    // 왼쪽 패널의 배 아이콘을 누르면 오는 화면
    page = <Titanic />;
  } else {
    page = <Home />;
  }

  return (
    <Layout
      email={email}
      onLogout={() => {
        navigate("/", true);
        setEmail(null);
      }}
    >
      {page}
    </Layout>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
