import { Ruler } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

// 측정 척도 4가지(명-서-등-비) 설명: 화면 안내 문구라 프론트에 고정
const SCALES = [
  { name: "명목 (Nominal)", meaning: "이름표처럼 구분만 함, 순서 없음", example: "성별, 탑승 항구, 객실 번호", operation: "같다 / 다르다" },
  { name: "서열 (Ordinal)", meaning: "순서는 있지만 간격은 같지 않음", example: "객실 등급(1·2·3등석), 나이대", operation: "크다 / 작다" },
  { name: "등간 (Interval)", meaning: "간격은 같지만 절대 0이 없음", example: "섭씨 온도, 연도 (타이타닉 데이터엔 없음)", operation: "더하기 / 빼기" },
  { name: "비율 (Ratio)", meaning: "간격이 같고 절대 0이 있음", example: "나이, 운임, 가족 수", operation: "곱하기 / 나누기" },
];

// 측정 척도 안내 상자: 제목·설명과 "측정 척도 안내" 버튼(누르면 4가지 척도 표가 열림)
export function ScaleGuide() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
      <div>
        <p className="text-sm font-semibold">측정 척도 · 명-서-등-비 (NOIR)</p>
        <p className="text-sm text-muted-foreground">
          피처마다 척도에 맞는 처리 방법을 고릅니다. 객실 등급은 분석 목적에 따라 순서를 반영하거나 그룹으로 구분할 수 있습니다.
        </p>
      </div>
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <Ruler aria-hidden />
            측정 척도 안내
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>측정 척도 · 명-서-등-비 (NOIR)</DialogTitle>
            <DialogDescription>아래로 갈수록 할 수 있는 계산이 늘어납니다.</DialogDescription>
          </DialogHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>척도</TableHead>
                <TableHead>뜻</TableHead>
                <TableHead>타이타닉 예</TableHead>
                <TableHead>가능한 계산</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {SCALES.map(({ name, meaning, example, operation }) => (
                <TableRow key={name}>
                  <TableCell className="font-medium">{name}</TableCell>
                  <TableCell className="whitespace-normal">{meaning}</TableCell>
                  <TableCell className="whitespace-normal">{example}</TableCell>
                  <TableCell>{operation}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DialogContent>
      </Dialog>
    </div>
  );
}
