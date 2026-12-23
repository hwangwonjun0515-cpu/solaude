import { redirect } from "next/navigation";

// 사무실 화면은 없앴다. 예전 주소로 들어오면 라운지로 보냄
export default function AdminPage() {
  redirect("/lounge");
}
