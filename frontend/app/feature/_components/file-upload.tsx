"use client";

import { useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { CircleCheck, FileSpreadsheet, Upload } from "lucide-react";

import { cn } from "cn";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";

// POST /feature/upload 응답 계약 (백엔드 Pydantic 모델 UploadSummary와 같은 필드)
type UploadSummary = {
  filename: string;
  saved_filename: string;
  size_bytes: number;
  row_count: number;
  column_count: number;
  columns: { name: string; missing_count: number; missing_rate: number }[];
  preview_rows: Record<string, string | null>[];
};

// 백엔드와 같은 제한 (백엔드에서도 다시 검사함)
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".csv", ".xls", ".xlsx"];

// 화면 표시용 파일 크기
function formatSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

// 파일을 백엔드로 보낼 수 있게 base64 글자로 바꾼다 (문의하기 첨부와 같은 방식)
function toBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(new Error("파일을 읽지 못했습니다."));
    reader.readAsDataURL(file);
  });
}

// csv·xls·xlsx 업로드: 끌어다 놓거나 고르면 바로 백엔드로 보내고, 백엔드가 검사 후 backend/launcher/feature/data에 저장한 결과를 보여 줌
export function FileUpload() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<UploadSummary | null>(null);

  // 고른 파일 확인 후 바로 업로드: csv·xls·xlsx가 아니거나 5MB를 넘으면 보내지 않고 알려 줌
  function pick(next: File | undefined) {
    setSummary(null);
    if (!next || uploading) return;
    if (!ALLOWED_EXTENSIONS.some((extension) => next.name.toLowerCase().endsWith(extension))) {
      setFile(null);
      setError("csv, xls, xlsx 파일만 올릴 수 있습니다.");
      return;
    }
    if (next.size > MAX_UPLOAD_BYTES) {
      setFile(null);
      setError("파일은 5MB까지 올릴 수 있습니다.");
      return;
    }
    setFile(next);
    void upload(next);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    pick(event.dataTransfer.files[0]);
  }

  function onChange(event: ChangeEvent<HTMLInputElement>) {
    pick(event.target.files?.[0]);
    event.target.value = ""; // 같은 파일을 다시 골라도 onChange가 불리게 비움
  }

  async function upload(file: File) {
    setUploading(true);
    setError(null);
    try {
      const data = await toBase64(file);
      setSummary(await api<UploadSummary>("/feature/upload", { filename: file.name, data }));
    } catch (reason) {
      setSummary(null);
      setError(reason instanceof Error ? reason.message : "업로드하지 못했습니다.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* 끌어다 놓기 영역: 눌러도 파일 고르기 창이 열림 */}
      <div
        role="button"
        tabIndex={0}
        aria-label="csv, xls, xlsx 파일 고르기"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        className={cn(
          "flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors hover:bg-muted/50",
          isDragging && "border-foreground bg-muted",
        )}
      >
        <Upload className="size-10 text-muted-foreground" aria-hidden />
        <div>
          <p className="font-semibold">csv·xls·xlsx 파일을 여기로 끌어다 놓으세요</p>
          <p className="text-sm text-muted-foreground">
            또는 눌러서 파일 고르기 · 놓으면 바로 저장 · csv·xls·xlsx · 최대 5MB · 위쪽 줄은 열 이름
          </p>
        </div>
        <input ref={inputRef} type="file" accept=".csv,text/csv,.xls,application/vnd.ms-excel,.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="hidden" onChange={onChange} />
      </div>

      {/* 올린 파일과 상태: 업로드 중 → 저장 완료(저장된 이름) */}
      {file && (
        <div className="flex items-center gap-3 rounded-lg border p-4">
          <FileSpreadsheet className="size-8 shrink-0 text-green-600" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{file.name}</p>
            <p className="text-sm text-muted-foreground">
              {formatSize(file.size)}
              {uploading && " · 업로드 중…"}
              {summary && ` · 저장됨: backend/launcher/feature/data/${summary.saved_filename}`}
            </p>
          </div>
          {summary && <CircleCheck className="size-6 shrink-0 text-green-600" aria-label="저장 완료" />}
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      {/* 업로드 결과: 백엔드가 검사한 요약 */}
      {summary && (
        <section className="flex flex-col gap-4 border-t pt-6">
          <h2 className="text-lg font-bold">업로드 결과</h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { label: "파일", value: summary.filename },
              { label: "크기", value: formatSize(summary.size_bytes) },
              { label: "행", value: `${summary.row_count}개` },
              { label: "열", value: `${summary.column_count}개` },
            ].map(({ label, value }) => (
              <div key={label} className="flex min-w-0 flex-col gap-1 rounded-lg border p-4">
                <span className="text-sm text-muted-foreground">{label}</span>
                <span className="truncate font-semibold">{value}</span>
              </div>
            ))}
          </div>

          <h3 className="font-semibold">열별 결측치</h3>
          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>열</TableHead>
                  <TableHead>결측 건수·비율</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary.columns.map(({ name, missing_count, missing_rate }) => (
                  <TableRow key={name}>
                    <TableCell className="font-medium">{name}</TableCell>
                    <TableCell>
                      {missing_count}건 · {missing_rate}%
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <h3 className="font-semibold">미리보기 (앞 {summary.preview_rows.length}행)</h3>
          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  {summary.columns.map(({ name }) => (
                    <TableHead key={name}>{name}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary.preview_rows.map((row, index) => (
                  <TableRow key={index}>
                    {summary.columns.map(({ name }) => (
                      <TableCell key={name}>
                        {row[name] ?? <span className="text-muted-foreground">결측</span>}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      )}
    </div>
  );
}
