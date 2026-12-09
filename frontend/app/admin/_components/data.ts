// 1단계용 가짜(더미) 데이터: 2단계에서 백엔드 API로 바꾼다
export type User = {
  id: number;
  name: string;
  email: string;
  suspended: boolean;
  joined: string;
};

export type Report = {
  id: number;
  title: string;
  author: string;
  date: string;
  done: boolean;
};

export const initialUsers: User[] = [
  { id: 1, name: "김민수", email: "minsu@example.com", suspended: false, joined: "2026-12-06" },
  { id: 2, name: "이서연", email: "seoyeon@example.com", suspended: false, joined: "2026-12-05" },
  { id: 3, name: "박지훈", email: "jihun@example.com", suspended: true, joined: "2026-12-03" },
  { id: 4, name: "최유진", email: "yujin@example.com", suspended: false, joined: "2026-11-28" },
  { id: 5, name: "정하늘", email: "haneul@example.com", suspended: false, joined: "2026-11-20" },
  { id: 6, name: "강도윤", email: "doyun@example.com", suspended: false, joined: "2026-11-12" },
];

export const initialReports: Report[] = [
  { id: 1, title: "답변에 잘못된 수도가 나와요", author: "이서연", date: "2026-12-07", done: false },
  { id: 2, title: "다른 사용자의 부적절한 행동 신고", author: "최유진", date: "2026-12-06", done: false },
  { id: 3, title: "로그인이 자주 풀려요", author: "정하늘", date: "2026-12-05", done: false },
  { id: 4, title: "화폐 질문을 더 지원해 주세요", author: "김민수", date: "2026-12-01", done: true },
];

export const todayUsage = 128;
