import { cn } from "cn";

import { Button } from "@/components/ui/button";
import type { Report } from "./data";

export function Reports({ reports, onResolve }: { reports: Report[]; onResolve: (id: number) => void }) {
  return (
    <ul className="flex flex-col rounded-lg border">
      {reports.map((report) => (
        <li
          key={report.id}
          className={cn(
            "flex items-center justify-between gap-4 border-b px-4 py-3 last:border-b-0",
            report.done && "bg-muted text-muted-foreground",
          )}
        >
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="font-medium">{report.title}</p>
            <p className="text-sm text-muted-foreground">
              {report.author} · {report.date}
            </p>
          </div>
          {report.done ? (
            <span className="shrink-0 text-sm">처리됨</span>
          ) : (
            <Button size="sm" onClick={() => onResolve(report.id)}>
              처리 완료
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}
