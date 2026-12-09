import { create } from "zustand";

// 로그인 상태를 모든 화면이 함께 씀
// email: undefined = 아직 확인 중, null = 로그아웃, 문자열 = 로그인한 이메일
// 토큰은 여기에 절대 넣지 않는다: 로그인은 백엔드가 설정한 httpOnly 쿠키로만 유지 (AGENTS.md)
type AuthState = {
  email: string | null | undefined;
  setEmail: (email: string | null) => void;
};

export const useAuthStore = create<AuthState>()((set) => ({
  email: undefined,
  setEmail: (email) => set({ email }),
}));
