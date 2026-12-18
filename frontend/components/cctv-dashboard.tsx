"use client";

import { useEffect, useState } from "react";
import type { SubmitEvent } from "react";
import { RotateCcw, Send, SlidersHorizontal } from "lucide-react";

import { SeoulMap } from "@/app/seoul-cctv/seoul-map";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/lib/api";
import type { AllocationParams, AllocationResult, AllocationStrategy, DistrictMap } from "@/lib/seoul-api";

const DEFAULT_CONDITION: AllocationParams = {
  year: 2027,
  total: 1000,
  minimum: 10,
  maximum: 150,
  strategy: "integer_programming",
};

// 슬라이더로 고르는 설정 (범위를 벗어난 조합은 백엔드 AllocationService가 거절한다)
const SLIDER_FIELDS: { key: "total" | "minimum" | "maximum"; label: string; min: number; max: number; step: number }[] = [
  { key: "total", label: "신규 설치 목표(대)", min: 0, max: 5000, step: 10 },
  { key: "minimum", label: "자치구별 최소(대)", min: 0, max: 200, step: 1 },
  { key: "maximum", label: "자치구별 최대(대)", min: 0, max: 300, step: 1 },
];

// 배분 전략 목록 (value는 백엔드 AllocationStrategy와 같은 값)
const STRATEGIES: { value: AllocationStrategy; label: string }[] = [
  { value: "equal", label: "균등 배분" },
  { value: "proportional", label: "비례 배분" },
  { value: "weighted", label: "가중치 배분" },
  { value: "greedy", label: "탐욕 알고리즘" },
  { value: "integer_programming", label: "정수계획법" },
  { value: "genetic", label: "유전 알고리즘" },
];

// 슬라이더 색: 진한 초록 막대 + 연한 초록 바탕
const SLIDER_CLASS =
  "[&_[data-slot=slider-range]]:bg-[#1f6f5c] [&_[data-slot=slider-track]]:bg-[#1f6f5c]/20 [&_[data-slot=slider-thumb]]:border-2 [&_[data-slot=slider-thumb]]:border-[#1f6f5c]";

// 전송 결과: 검거율이 가장 높아지는 구별 신규 CCTV 배분 (백엔드가 많이 받은 순으로 정렬해 보냄)
function AllocationTable({ result }: { result: AllocationResult }) {
  const { params, arrest_rate_before, arrest_rate_after, districts } = result;
  const strategy = STRATEGIES.find((item) => item.value === params.strategy)?.label ?? params.strategy;
  return (
    <div className="flex flex-col gap-2 pt-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <p className="font-semibold">
          {params.year}년 · {strategy} · {params.total.toLocaleString("ko-KR")}대 (구별 {params.minimum}~{params.maximum}대)
        </p>
        <p>
          서울 예상 검거율 {arrest_rate_before.toFixed(2)}% → <span className="font-semibold">{arrest_rate_after.toFixed(2)}%</span>{" "}
          <span className="text-muted-foreground">(+{(arrest_rate_after - arrest_rate_before).toFixed(2)}%p)</span>
        </p>
      </div>
      <div className="max-h-80 overflow-y-auto rounded-lg border [&_[data-slot=table-container]]:overflow-visible">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-muted">
            <TableRow>
              <TableHead>순위</TableHead>
              <TableHead>자치구</TableHead>
              <TableHead>현재 CCTV</TableHead>
              <TableHead>신규 배분</TableHead>
              <TableHead>예상 검거율</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {districts.map((row, index) => (
              <TableRow key={row.district}>
                <TableCell>{index + 1}</TableCell>
                <TableCell>{row.district}</TableCell>
                <TableCell>{row.cctv_before.toLocaleString("ko-KR")}대</TableCell>
                <TableCell className="font-semibold">+{row.allocated.toLocaleString("ko-KR")}대</TableCell>
                <TableCell>
                  {row.arrest_rate_before.toFixed(2)}% → {row.arrest_rate_after.toFixed(2)}%
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

// 09 Folium 지도 시각화: _seoul_map.html을 옮긴 지도 + 시뮬레이션 설정. 데이터와 검사는 모두 백엔드(/seoul/...)가 한다
export function CctvDashboard() {
  const [districts, setDistricts] = useState<DistrictMap[] | null>(null);
  const [condition, setCondition] = useState(DEFAULT_CONDITION);
  const [error, setError] = useState("");
  const [result, setResult] = useState<AllocationResult | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    api<DistrictMap[]>("/seoul/map")
      .then(setDistricts)
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "지도 데이터를 불러오지 못했습니다."));
  }, []);

  if (!districts) {
    return error
      ? <p role="alert" className="text-sm text-destructive">{error}</p>
      : <p className="text-sm text-muted-foreground">지도 데이터를 불러오는 중…</p>;
  }

  function reset() {
    setCondition(DEFAULT_CONDITION);
    setError("");
    setResult(null);
  }

  // 전송: 설정 값을 보내고, 백엔드(seoul_service)가 계산한 검거율 최대 구별 배분을 그대로 보여 준다
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    setResult(null);
    try {
      const optimized = await api<AllocationResult>("/seoul/optimize", condition);
      setCondition(optimized.params);
      setResult(optimized);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "조건을 확인하지 못했습니다.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={submit} className="flex flex-col gap-3 rounded-xl border bg-card px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h4 className="flex items-center gap-2 text-sm font-semibold">
              <SlidersHorizontal className="size-4" aria-hidden /> 시뮬레이션 설정
            </h4>
            <Badge variant="secondary">입력 예시</Badge>
          </div>
          <div className="flex gap-2">
            <Button type="button" size="sm" variant="outline" onClick={reset} disabled={pending}>
              <RotateCcw aria-hidden /> 초기화
            </Button>
            <Button type="submit" size="sm" disabled={pending} className="bg-[#1f6f5c] text-white hover:bg-[#1f6f5c]/90">
              <Send aria-hidden /> {pending ? "전송 중…" : "전송"}
            </Button>
          </div>
        </div>

        <div className="grid items-start gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-[6rem_1fr_1fr_1fr_11rem]">
          <label className="flex flex-col gap-2 text-xs font-medium">
            배분 연도
            <Input
              type="number"
              required
              className="h-9"
              value={condition.year}
              onChange={(event) => setCondition({ ...condition, year: Number(event.target.value) })}
            />
          </label>
          {SLIDER_FIELDS.map(({ key, label, min, max, step }) => (
            <div key={key} className="flex flex-col gap-3 text-xs font-medium">
              <span id={`${key}-label`} className="whitespace-nowrap">{label}</span>
              <Slider
                aria-labelledby={`${key}-label`}
                min={min}
                max={max}
                step={step}
                value={[condition[key]]}
                onValueChange={([value]) => setCondition({ ...condition, [key]: value })}
                className={SLIDER_CLASS}
              />
              {/* 숫자를 직접 입력해도 슬라이더와 같은 값이 바뀐다 (슬라이더 범위 안으로 맞춤) */}
              <Input
                type="number"
                min={min}
                max={max}
                step={step}
                aria-labelledby={`${key}-label`}
                value={condition[key]}
                onChange={(event) => {
                  const value = Math.min(max, Math.max(min, Math.round(Number(event.target.value) || 0)));
                  setCondition({ ...condition, [key]: value });
                }}
                className="h-9 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
            </div>
          ))}
          <div className="flex flex-col gap-2 text-xs font-medium">
            <span id="strategy-label">배분 전략</span>
            <Select
              value={condition.strategy}
              onValueChange={(value) => {
                const strategy = STRATEGIES.find((item) => item.value === value);
                if (strategy) setCondition({ ...condition, strategy: strategy.value });
              }}
            >
              <SelectTrigger className="w-full" aria-labelledby="strategy-label">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STRATEGIES.map(({ value, label }) => (
                  <SelectItem
                    key={value}
                    value={value}
                    className="focus:bg-[#1f6f5c]/10 focus:text-[#1f6f5c] dark:focus:text-emerald-300"
                  >
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          서울 25개 구 · 전송하면 예상 검거율이 가장 높아지도록 구별 신규 CCTV를 배분해 아래 표에 표시합니다. 검거율 효과는
          인구 1천 명당 CCTV와 검거율의 로그 회귀로 가정한 실습용 추정치입니다.
        </p>

        <div aria-live="polite">
          {error ? (
            <p role="alert" className="text-xs text-destructive">{error}</p>
          ) : result ? (
            <AllocationTable result={result} />
          ) : null}
        </div>
      </form>

      <Tabs defaultValue="map">
        <TabsList>
          <TabsTrigger value="map">자치구 지도</TabsTrigger>
          <TabsTrigger value="correlation">범죄 상관관계</TabsTrigger>
          <TabsTrigger value="heatmap">유형별 히트맵</TabsTrigger>
        </TabsList>
        <TabsContent value="map" className="flex flex-col gap-2">
          <SeoulMap districts={districts} />
          <p className="text-xs text-muted-foreground">
            Folium 지도와 같은 자치구별 지표입니다. 범죄·검거는 2021년, CCTV·인구는 2025년 기준입니다.
          </p>
        </TabsContent>
        <TabsContent value="correlation">
          <p className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">범죄 상관관계는 준비 중입니다.</p>
        </TabsContent>
        <TabsContent value="heatmap">
          <p className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">유형별 히트맵은 준비 중입니다.</p>
        </TabsContent>
      </Tabs>
    </div>
  );
}
