import { Cctv } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { CctvDashboard } from "@/components/cctv-dashboard";
import { SeoulToc } from "./seoul-toc";

// 제목은 서버에서 그리고, 지도·설정처럼 백엔드 데이터와 입력이 있는 부분만 Client Component(CctvDashboard)
export default function SeoulCctvPage() {
  return (
    <main className="flex flex-1 flex-col gap-4">
      <SeoulToc />
      <div className="flex flex-col gap-5 rounded-xl border bg-card p-5">
        {/* 프로젝트 소개 */}
        <header className="flex items-start justify-between gap-4 border-b pb-4">
          <div className="flex items-center gap-3">
            <Cctv className="size-10 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden />
            <div>
              <h2 className="text-lg font-bold">내가 서울시장이라면 CCTV 1,000대를 어디에 배분할까?</h2>
              <p className="text-xs text-muted-foreground">Seoul CCTV · Data Analysis Project</p>
            </div>
          </div>
          <Badge variant="secondary">실습 프로젝트 02</Badge>
        </header>

        <section id="folium-map" className="flex scroll-mt-8 flex-col gap-3">
          <h3 className="text-base font-bold">09 Folium 지도 시각화</h3>
          <CctvDashboard />
        </section>
      </div>
    </main>
  );
}
