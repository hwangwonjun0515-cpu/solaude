import { create } from "zustand";

// 백엔드 GET /me 응답 (backend/shared/auth/model/auth_model.py의 MeResponse와 같은 모양)
export type MeResponse = {
  email: string | null;
  is_admin: boolean;
};

// 로그인 상태를 모든 화면이 함께 씀
// email: undefined = 아직 확인 중, null = 로그아웃, 문자열 = 로그인한 이메일
// isAdmin: 관리자 화면을 보여 줄지 정하는 표시용 값. 실제 관리자 API는 백엔드가 따로 막는다
// 토큰은 여기에 절대 넣지 않는다: 로그인은 백엔드가 설정한 httpOnly 쿠키로만 유지 (AGENTS.md)
type AuthState = {
  email: string | null | undefined;
  isAdmin: boolean;
  setUser: (email: string | null, isAdmin: boolean) => void;
};

export const useAuthStore = create<AuthState>()((set) => ({
  email: undefined,
  isAdmin: false,
  setUser: (email, isAdmin) => set({ email, isAdmin }),
}));
