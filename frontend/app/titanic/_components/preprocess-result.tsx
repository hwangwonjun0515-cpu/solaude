"use client";

import { useState } from "react";
import { MoveHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

// POST /titanic/preprocess 응답 계약 (백엔드 Pydantic 모델 PreprocessResult와 같은 필드)
export type PreprocessResult = {
  before_row_count: number;
  row_count: number;
  dropped_row_count: number;
  selected_feature_count: number;
  excluded_feature_count: number;
  missing_count: number;
  filled_missing_count: number;
  changed_row_count: number;
  columns: { name: string; label: string; source_column: string }[];
  rows: { values: Record<string, string | number | null>; changed_columns: string[] }[];
};

// 피처별 분석 척도 한 줄: 화면에 보여 줄 글자만 받음
export type ScaleNote = { name: string; text: string };

const PAGE_SIZE = 20;

// 03 전처리 결과: 요약 카드, 피처별 척도, 전체/변경된 행 탭, 20행씩 페이지 표
export function PreprocessResultView({ result, scaleNotes }: { result: PreprocessResult; scaleNotes: ScaleNote[] }) {
  const [view, setView] = useState<"all" | "changed">("all");
  const [page, setPage] = useState(0);

  const rows = view === "all" ? result.rows : result.rows.filter((row) => row.changed_columns.length > 0);
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pageRows = rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const hasOrdinalPclass = scaleNotes.some((note) => note.name === "pclass");

  const summary = [
    { label: "처리 전", value: `${result.before_row_count}명` },
    { label: "처리 후", value: `${result.row_count}명` },
    { label: "선택 피처", value: `${result.selected_feature_count}개` },
    { label: "제외 피처", value: `${result.excluded_feature_count}개` },
  ];

  function changeView(next: "all" | "changed") {
    setView(next);
    setPage(0);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {summary.map(({ label, value }) => (
          <div key={label} className="flex flex-col gap-1 rounded-lg border p-4">
            <span className="text-sm text-muted-foreground">{label}</span>
            <span className="font-semibold">{value}</span>
          </div>
        ))}
      </div>

      {/* 피처별 분석 척도: 눌러서 펼침 */}
      <details className="group rounded-lg border px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium">
          피처별 분석 척도{hasOrdinalPclass && " · 객실 등급은 서열척도로 적용"}
        </summary>
        <ul className="mt-3 grid gap-1 text-sm text-muted-foreground sm:grid-cols-2">
          {scaleNotes.map(({ name, text }) => (
            <li key={name}>{text}</li>
          ))}
        </ul>
      </details>

      <p className="text-sm text-muted-foreground">
        채운 결측값 {result.filled_missing_count}건 · 남은 결측값 {result.missing_count}건
        {result.dropped_row_count > 0 && ` · 결측 행 ${result.dropped_row_count}명 삭제`} · 값이 바뀐 승객 {result.changed_row_count}명
      </p>

      {/* 탭: 전체 결과 / 변경된 행만 */}
      <div className="flex gap-2" role="tablist">
        <Button size="sm" role="tab" aria-selected={view === "all"} variant={view === "all" ? "default" : "outline"} onClick={() => changeView("all")}>
          전체 결과
        </Button>
        <Button
          size="sm"
          role="tab"
          aria-selected={view === "changed"}
          variant={view === "changed" ? "default" : "outline"}
          onClick={() => changeView("changed")}
        >
          변경된 행만
        </Button>
      </div>

      {/* 페이지 정보와 이동 */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-muted-foreground">
          {rows.length}명 · {page + 1} / {pageCount} 페이지
        </span>
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <MoveHorizontal className="size-3.5" aria-hidden />
          좌우로 스크롤해 모든 열을 확인하세요.
        </span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>
            이전
          </Button>
          <Button variant="outline" size="sm" disabled={page >= pageCount - 1} onClick={() => setPage(page + 1)}>
            다음
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              {result.columns.map(({ name, label, source_column }) => (
                <TableHead key={name}>
                  {label}({source_column})
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageRows.length === 0 && (
              <TableRow>
                <TableCell colSpan={result.columns.length} className="text-center text-muted-foreground">
                  바뀐 행이 없습니다.
                </TableCell>
              </TableRow>
            )}
            {pageRows.map((row, index) => (
              <TableRow key={page * PAGE_SIZE + index}>
                {result.columns.map(({ name }) => {
                  const value = row.values[name];
                  return (
                    // 이름처럼 긴 글은 줄바꿈해서 표가 너무 넓어지지 않게 함, 빈 값은 흐린 "결측"으로 표시
                    <TableCell key={name} className={name === "name" ? "min-w-48 whitespace-normal" : undefined}>
                      {value === null || value === undefined ? <span className="text-muted-foreground">결측</span> : value}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
