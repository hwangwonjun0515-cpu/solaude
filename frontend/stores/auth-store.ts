import { create } from "zustand";

// 백엔드 GET /me 응답 (backend/shared/auth/model/auth_model.py의 MeResponse와 같은 모양)
export type MeResponse = {
  email: string | null;
  is_admin: boolean;
  is_owner: boolean;
};

// 로그인 상태를 모든 화면이 함께 씀
// email: undefined = 아직 확인 중, null = 로그아웃, 문자열 = 로그인한 이메일
// isAdmin: 관리자 화면에 들어오는 팀원, isOwner: 메일함까지 쓰는 주인 (둘 다 화면 표시용, 실제 API는 백엔드가 막는다)
// 토큰은 여기에 절대 넣지 않는다: 로그인은 백엔드가 설정한 httpOnly 쿠키로만 유지 (AGENTS.md)
type AuthState = {
  email: string | null | undefined;
  isAdmin: boolean;
  isOwner: boolean;
  setUser: (user: MeResponse) => void;
};

export const LOGGED_OUT: MeResponse = { email: null, is_admin: false, is_owner: false };

export const useAuthStore = create<AuthState>()((set) => ({
  email: undefined,
  isAdmin: false,
  isOwner: false,
  setUser: (user) => set({ email: user.email, isAdmin: user.is_admin, isOwner: user.is_owner }),
}));
