import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { api } from "./api";
import { LoginForm } from "@/components/login-form";
import { Button } from "@/components/ui/button";
import { Admin } from "./admin/Admin";
import { Home } from "./Home";
import "./index.css";
import "./style.css";

// 주소의 #login 여부로 화면을 고른다 → 브라우저 뒤로가기로 메인에 돌아갈 수 있음
function useHash() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const update = () => setHash(window.location.hash);
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  return hash;
}

function goHome() {
  history.replaceState(null, "", window.location.pathname + window.location.search);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

function App() {
  const [email, setEmail] = useState<string | null | undefined>(undefined);
  const hash = useHash();
  useEffect(() => {
    api<{ email: string }>("/me").then((user) => setEmail(user.email), () => setEmail(null));
  }, []);

  if (email === undefined) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-background p-6 font-sans">
        <p role="status">로그인 상태 확인 중…</p>
      </main>
    );
  }
  if (email) {
    // 지금은 로그인하면 관리자 화면으로 보낸다 (관리자 권한 검사는 나중에 서버에서)
    return (
      <Admin
        onLogout={() => {
          goHome();
          setEmail(null);
        }}
      />
    );
  }
  if (hash === "#login") {
    return (
      <main className="flex min-h-svh w-full items-center justify-center bg-background p-6 font-sans md:p-10">
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Button asChild variant="link" className="self-start px-0">
            <a href="#">← 메인으로</a>
          </Button>
          <LoginForm
            onLogin={(user) => {
              goHome();
              setEmail(user);
            }}
          />
        </div>
      </main>
    );
  }
  return <Home />;
}

createRoot(document.getElementById("root")!).render(<App />);
