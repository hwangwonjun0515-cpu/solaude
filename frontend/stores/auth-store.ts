import { create } from "zustand";

// 백엔드 GET /me 응답 (backend/shared/auth/model/auth_model.py의 MeResponse와 같은 모양)
export type MeResponse = {
  email: string | null;
  is_admin: boolean;
  is_owner: boolean;
  is_workspace_member: boolean;
  needs_current_password: boolean;
};

// 로그인 상태를 모든 화면이 함께 씀
// email: undefined = 아직 확인 중, null = 로그아웃, 문자열 = 로그인한 이메일
// isAdmin: 관리 화면(사주)에 들어오는 팀원, isOwner: 메일함·라운지까지 쓰는 주인, isWorkspaceMember: 작업장을 쓰는 우리 팀 (모두 화면 표시용, 실제 API는 백엔드가 막는다)
// 토큰은 여기에 절대 넣지 않는다: 로그인은 백엔드가 설정한 httpOnly 쿠키로만 유지 (AGENTS.md)
type AuthState = {
  email: string | null | undefined;
  isAdmin: boolean;
  isOwner: boolean;
  isWorkspaceMember: boolean;
  needsCurrentPassword: boolean; // 비밀번호를 바꿀 때 현재 비밀번호를 물어야 하는지
  setUser: (user: MeResponse) => void;
};

export const LOGGED_OUT: MeResponse = { email: null, is_admin: false, is_owner: false, is_workspace_member: false, needs_current_password: false };

export const useAuthStore = create<AuthState>()((set) => ({
  email: undefined,
  isAdmin: false,
  isOwner: false,
  isWorkspaceMember: false,
  needsCurrentPassword: false,
  setUser: (user) =>
    set({
      email: user.email,
      isAdmin: user.is_admin,
      isOwner: user.is_owner,
      isWorkspaceMember: user.is_workspace_member,
      needsCurrentPassword: user.needs_current_password,
    }),
}));
