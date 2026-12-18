"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import type { DistrictMap, MetricKey } from "@/lib/seoul-api";

// 5분위 색: 낮음 → 높음 (_seoul_map.html과 같은 ColorBrewer Reds)
const COLORS = ["#fee5d9", "#fcae91", "#fb6a4a", "#de2d26", "#a50f15"];

const METRICS: { key: MetricKey; label: string; unit: string }[] = [
  { key: "crime_count", label: "범죄 건수 (2021)", unit: "건" },
  { key: "crime_per_10k", label: "인구 1만 명당 범죄", unit: "건" },
  { key: "arrest_count", label: "검거 건수 (2021)", unit: "건" },
  { key: "cctv_count", label: "CCTV 수 (2025)", unit: "대" },
  { key: "population", label: "인구 (2025)", unit: "명" },
];

const WIDTH = 420;
const PADDING = 8;
// 서울 위도에서 경도 1도는 위도 1도보다 짧아서(cos 37.55°) 가로를 줄여야 모양이 맞다
const LNG_SCALE = Math.cos((37.55 * Math.PI) / 180);

type Props = {
  districts: DistrictMap[];
};

const ANIMATION_MS = 450;

// 값이 바뀌면 이전 값에서 새 값까지 숫자가 부드럽게 올라가거나 내려간다 (움직임 줄이기 설정이면 바로 바뀜)
function AnimatedNumber({ value, digits }: { value: number; digits: number }) {
  const [shown, setShown] = useState(value);
  const shownRef = useRef(value);

  useEffect(() => {
    const from = shownRef.current;
    if (from === value) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = reduce ? 1 : Math.min(1, (now - start) / ANIMATION_MS);
      const eased = 1 - (1 - progress) ** 3; // 처음엔 빠르게, 끝에서 천천히
      shownRef.current = from + (value - from) * eased;
      setShown(shownRef.current);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <>{shown.toLocaleString("ko-KR", { minimumFractionDigits: digits, maximumFractionDigits: digits })}</>;
}

// 구별 지표 지도(왼쪽)와 고른 구의 프로그레스 바(오른쪽). 구에 마우스를 올리면 그 구의 값으로 부드럽게 바뀐다
export function SeoulMap({ districts }: Props) {
  const [selected, setSelected] = useState("노원구");
  const [colorMetric, setColorMetric] = useState<MetricKey>("crime_count");

  const projection = useMemo(() => {
    const points = districts.flatMap((row) => row.boundary);
    const xs = points.map(([lng]) => lng * LNG_SCALE);
    const ys = points.map(([, lat]) => lat);
    const minX = Math.min(...xs);
    const maxY = Math.max(...ys);
    const scale = (WIDTH - PADDING * 2) / (Math.max(...xs) - minX);
    const height = (maxY - Math.min(...ys)) * scale + PADDING * 2;
    const toPoint = (lng: number, lat: number) =>
      [PADDING + (lng * LNG_SCALE - minX) * scale, PADDING + (maxY - lat) * scale] as const;
    return { height, toPoint };
  }, [districts]);

  const byName = useMemo(() => new Map(districts.map((row) => [row.district, row])), [districts]);
  const current = byName.get(selected);

  return (
    <div className="flex flex-col gap-2">
      <div className="grid gap-3 md:grid-cols-[1fr_12rem]">
        <div className="flex items-center justify-center rounded-xl border bg-card p-2">
          <svg
            viewBox={`0 0 ${WIDTH} ${projection.height}`}
            role="img"
            aria-label="서울 자치구별 지표 지도"
            className="h-auto w-full"
          >
            {districts.map(({ district, boundary, levels }) => {
              const level = levels[colorMetric];
              const points = boundary.map(([lng, lat]) => projection.toPoint(lng, lat).join(",")).join(" ");
              return (
                <polygon
                  key={district}
                  points={points}
                  fill={COLORS[level]}
                  stroke="white"
                  strokeWidth={1.5}
                  className="cursor-pointer outline-none"
                  tabIndex={0}
                  aria-label={district}
                  // 마우스를 올리면(키보드는 Tab으로 이동하면) 그 구를 보여 준다
                  onMouseEnter={() => setSelected(district)}
                  onFocus={() => setSelected(district)}
                >
                  <title>{district}</title>
                </polygon>
              );
            })}
            {/* 고른 구 테두리는 맨 위에 다시 그려야 옆 구에 가리지 않는다 */}
            {districts
              .filter(({ district }) => district === selected)
              .map(({ district, boundary }) => (
                <polygon
                  key={`${district}-outline`}
                  points={boundary.map(([lng, lat]) => projection.toPoint(lng, lat).join(",")).join(" ")}
                  fill="none"
                  stroke="#333"
                  strokeWidth={2.5}
                  pointerEvents="none"
                />
              ))}
            {districts.map(({ district, station_lat, station_lng }) => {
              const [x, y] = projection.toPoint(station_lng, station_lat);
              return (
                <circle key={district} cx={x} cy={y} r={3.5} fill="#222" stroke="white" strokeWidth={1.5} pointerEvents="none">
                  <title>{`${district} 경찰서`}</title>
                </circle>
              );
            })}
          </svg>
        </div>

        <aside className="flex flex-col gap-3 rounded-xl border bg-card p-3" aria-label={`${selected} 지표`}>
          <h4 className="text-sm font-semibold">{selected}</h4>
          {current ? (
            <ul className="flex flex-col gap-2.5">
              {METRICS.map(({ key, label, unit }) => {
                const value = current[key];
                const percent = (value / maxOf(districts, key)) * 100;
                const active = key === colorMetric;
                return (
                  <li key={key} className="flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => setColorMetric(key)}
                      aria-pressed={active}
                      className={cn("flex justify-between gap-2 text-left text-xs", active && "font-semibold")}
                    >
                      <span>{label}</span>
                      <span className="tabular-nums">
                        <AnimatedNumber value={value} digits={key === "crime_per_10k" ? 1 : 0} />
                        {unit}
                      </span>
                    </button>
                    <div
                      role="meter"
                      aria-label={`${selected} ${label}`}
                      aria-valuenow={value}
                      aria-valuemin={0}
                      aria-valuemax={maxOf(districts, key)}
                      className="h-2 rounded-full bg-muted"
                    >
                      <div
                        className={cn(
                          "h-full rounded-full transition-[width] duration-[450ms] ease-out motion-reduce:transition-none",
                          active ? "bg-[#de2d26]" : "bg-slate-500",
                        )}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-xs text-muted-foreground">지도에서 구에 마우스를 올리세요.</p>
          )}
          <p className="text-xs text-muted-foreground">
            막대 길이는 25개 구 중 최댓값 대비 비율입니다. 지표 이름을 누르면 그 지표로 지도를 칠합니다.
          </p>
        </aside>
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <span className="mr-1">낮음</span>
          {COLORS.map((color) => (
            <span key={color} className="inline-block h-3 w-5" style={{ background: color }} />
          ))}
          <span className="ml-1">높음</span>
          <span className="ml-2">(5분위)</span>
        </div>
        <span className="flex items-center gap-1">
          <span className="inline-block size-2 rounded-full bg-[#222]" /> 경찰서 위치
        </span>
      </div>
    </div>
  );
}

function maxOf(districts: DistrictMap[], key: MetricKey) {
  return Math.max(...districts.map((row) => row[key]));
}
