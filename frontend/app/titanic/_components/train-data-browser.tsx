"use client";

import { useEffect, useState } from "react";
import type { SubmitEvent } from "react";
import { MoveHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";

// GET /titanic/train 응답 계약 (백엔드 Pydantic 모델 TrainPage와 같은 필드)
type TrainPage = {
  total_count: number;
  page: number;
  page_count: number;
  columns: { name: string; label: string; source_column: string }[];
  rows: Record<string, string | null>[];
};

// 백엔드에 보낼 검색 조건: 검색 버튼을 눌러야 바뀜 (입력 중인 값과 구분)
type Query = { column: string; keyword: string; page: number };

// 01 학습 데이터 카드를 누르면 열리는 train.csv 원본: 열 선택 + 검색어로 거르고 20행씩 넘겨 봄
export function TrainDataBrowser() {
  const [data, setData] = useState<TrainPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [column, setColumn] = useState("all");
  const [keyword, setKeyword] = useState("");
  const [query, setQuery] = useState<Query>({ column: "all", keyword: "", page: 1 });

  useEffect(() => {
    const params = new URLSearchParams({ column: query.column, keyword: query.keyword, page: String(query.page) });
    api<TrainPage>(`/titanic/train?${params}`)
      .then((page) => {
        setData(page);
        setError(null);
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "train.csv를 불러오지 못했습니다."));
  }, [query]);

  function search(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuery({ column, keyword, page: 1 });
  }

  return (
    <section className="flex flex-col gap-3">
      <h4 className="text-sm font-semibold">train.csv 원본</h4>

      <form onSubmit={search} className="flex gap-2">
        <NativeSelect aria-label="검색할 열" value={column} onChange={(event) => setColumn(event.target.value)}>
          <NativeSelectOption value="all">전체 열</NativeSelectOption>
          {data?.columns.map(({ name, label, source_column }) => (
            <NativeSelectOption key={name} value={name}>
              {label}({source_column})
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Input
          aria-label="검색어"
          placeholder="검색어 입력"
          value={keyword}
          maxLength={100}
          onChange={(event) => setKeyword(event.target.value)}
        />
        <Button type="submit" variant="outline">
          검색
        </Button>
      </form>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {!data && !error && <p className="text-sm text-muted-foreground">train.csv 불러오는 중…</p>}

      {data && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="text-muted-foreground">
              {data.total_count}명 · {data.page} / {data.page_count} 페이지
            </span>
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <MoveHorizontal className="size-3.5" aria-hidden />
              좌우로 스크롤해 모든 열을 확인하세요.
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={data.page <= 1}
                onClick={() => setQuery({ ...query, page: data.page - 1 })}
              >
                이전
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={data.page >= data.page_count}
                onClick={() => setQuery({ ...query, page: data.page + 1 })}
              >
                다음
              </Button>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  {data.columns.map(({ name, label, source_column }) => (
                    <TableHead key={name}>
                      {label}({source_column})
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.rows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={data.columns.length} className="text-center text-muted-foreground">
                      검색 결과가 없습니다.
                    </TableCell>
                  </TableRow>
                )}
                {data.rows.map((row, index) => (
                  <TableRow key={row.passenger_id ?? index}>
                    {data.columns.map(({ name }) => (
                      <TableCell key={name}>{row[name] ?? "—"}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </section>
  );
}
