"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useAuthStore } from "@/stores/auth-store";
import { LoungeRoom } from "./_components/lounge-room";

// 라운지 화면: 로그인한 사람은 누구나(일반 회원·관리자) 이용. 로그인하지 않았으면 /login으로 보냄
export default function LoungePage() {
  const email = useAuthStore((state) => state.email);
  const router = useRouter();
  useEffect(() => {
    if (!email) router.replace("/login");
  }, [email, router]);

  return email ? <LoungeRoom /> : null;
}
