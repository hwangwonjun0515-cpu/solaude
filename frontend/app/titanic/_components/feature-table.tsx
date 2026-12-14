"use client";

import { useEffect, useState } from "react";
import { Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { PreprocessResultView } from "./preprocess-result";
import type { PreprocessResult } from "./preprocess-result";
import { ScaleGuide } from "./scale-guide";

// GET /titanic/features 응답 계약 (백엔드 Pydantic 모델 TitanicFeature와 같은 필드)
type TreatmentOption = { value: string; label: string };

type TitanicFeature = {
  group: "original" | "derived";
  is_target: boolean;
  name: string;
  column: string;
  label: string;
  data_type: "integer" | "float" | "categorical" | "text";
  scale: "nominal" | "ordinal" | "ratio";
  variable_kind: "categorical" | "numerical";
  missing_count: number | null;
  missing_rate: number | null;
  outlier_count: number | null;
  lower_bound: number | null;
  upper_bound: number | null;
  is_used: boolean;
  treatment_options: TreatmentOption[];
  default_treatment: string | null;
};

// 화면 표시용 한글 이름 (값은 백엔드가 정한 영어 코드 그대로)
const DATA_TYPE_LABELS: Record<TitanicFeature["data_type"], string> = {
  integer: "정수",
  float: "실수",
  categorical: "문자열",
  text: "문자열",
};

const SCALE_LABELS: Record<TitanicFeature["scale"], string> = {
  nominal: "명목",
  ordinal: "서열",
  ratio: "비율",
};

const VARIABLE_KIND_LABELS: Record<TitanicFeature["variable_kind"], string> = {
  categorical: "범주형",
  numerical: "수치형",
};

const COLUMN_COUNT = 7;

// 사람이 고른 값: 피처별 사용 여부와 처리 방법 ("" = 아직 안 고름, 화면 안에서만 쓰는 지역 상태)
type FeatureChoice = { is_used: boolean; treatment: string };

// 백엔드가 정한 기본값(추천 선택)으로 고른 값을 만든다: 처음 불러올 때와 "추천 선택" 버튼에서 같이 씀
function recommendedChoices(features: TitanicFeature[]): Record<string, FeatureChoice> {
  return Object.fromEntries(
    features.map((feature) => [feature.name, { is_used: feature.is_used, treatment: feature.default_treatment ?? "" }]),
  );
}

// 02 데이터 진단 및 전처리 표 + 03 전처리 결과: 체크박스로 사용 여부, 셀렉트로 처리 방법을 고르고 백엔드에 적용을 요청
export function FeatureTable() {
  const [features, setFeatures] = useState<TitanicFeature[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [choices, setChoices] = useState<Record<string, FeatureChoice>>({});
  const [hideExcluded, setHideExcluded] = useState(false);
  const [result, setResult] = useState<PreprocessResult | null>(null);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);
  // 적용에 성공하면 02 표를 접고 한 줄 요약만 보여 줌 ("규칙 수정"으로 다시 펼침)
  const [collapsed, setCollapsed] = useState(false);
  // 적용할 때마다 늘려 결과 화면(탭·페이지)을 처음 상태로 되돌림
  const [resultVersion, setResultVersion] = useState(0);

  useEffect(() => {
    api<TitanicFeature[]>("/titanic/features")
      .then((data) => {
        setFeatures(data);
        setChoices(recommendedChoices(data));
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "피처 정보를 불러오지 못했습니다."));
  }, []);

  function choose(name: string, change: Partial<FeatureChoice>) {
    setChoices((old) => {
      const current = old[name];
      return current ? { ...old, [name]: { ...current, ...change } } : old;
    });
  }

  // 전체 선택: 원본 피처를 모두 체크 (파생 피처는 연습용이라 그대로 둠)
  function selectAll() {
    if (!features) return;
    setChoices((old) =>
      Object.fromEntries(
        Object.entries(old).map(([name, choice]) => {
          const feature = features.find((item) => item.name === name);
          return [name, feature?.group === "original" ? { ...choice, is_used: true } : choice];
        }),
      ),
    );
  }

  // 전처리 적용: 체크한 원본 피처와 고른 방법만 백엔드로 보냄 (정답 컬럼은 항상 포함, 파생 피처는 연습용이라 보내지 않음)
  async function applyPreprocess() {
    if (!features) return;
    const selected = features
      .filter((feature) => feature.group === "original" && !feature.is_target && choices[feature.name]?.is_used)
      .map((feature) => ({ name: feature.name, treatment: choices[feature.name]?.treatment ?? "" }));
    setApplying(true);
    setApplyError(null);
    try {
      setResult(await api<PreprocessResult>("/titanic/preprocess", { features: selected }));
      setResultVersion((version) => version + 1);
      setCollapsed(true);
    } catch (reason) {
      setResult(null);
      setApplyError(reason instanceof Error ? reason.message : "전처리를 적용하지 못했습니다.");
    } finally {
      setApplying(false);
    }
  }

  if (error) return <p className="text-sm text-destructive">{error}</p>;
  if (!features) return <p className="text-sm text-muted-foreground">데이터 진단 중…</p>;

  const originals = features.filter((feature) => feature.group === "original");
  const targetCount = originals.filter((feature) => feature.is_target).length;
  const selectedCount = originals.filter((feature) => !feature.is_target && choices[feature.name]?.is_used).length;
  const excludedCount = originals.length - targetCount - selectedCount;
  const excludedLabels = originals
    .filter((feature) => !feature.is_target && !choices[feature.name]?.is_used)
    .map((feature) => feature.label);
  // 03의 "피처별 분석 척도": 결과에 들어간 원본 피처(정답 포함)의 척도
  const scaleNotes = originals
    .filter((feature) => feature.is_target || choices[feature.name]?.is_used)
    .map((feature) => ({
      name: feature.name,
      text: `${feature.label}(${feature.column}) · ${SCALE_LABELS[feature.scale]} ${VARIABLE_KIND_LABELS[feature.variable_kind]}`,
    }));
  const derivedSelectedCount = features.filter((feature) => feature.group === "derived" && choices[feature.name]?.is_used).length;

  function visibleRows(group: TitanicFeature["group"]) {
    return features?.filter(
      (feature) => feature.group === group && (!hideExcluded || feature.is_target || choices[feature.name]?.is_used),
    ) ?? [];
  }

  function renderRow(feature: TitanicFeature) {
    const choice = choices[feature.name];
    const isUsed = feature.is_target || (choice?.is_used ?? false);
    const [onlyOption] = feature.treatment_options;
    return (
      <TableRow key={feature.name} className={isUsed ? undefined : "text-muted-foreground"}>
        <TableCell>
          {feature.is_target ? (
            <Lock className="size-4 text-muted-foreground" aria-label="정답 컬럼은 항상 사용" />
          ) : (
            <Checkbox
              aria-label={`${feature.label} 사용`}
              checked={isUsed}
              onCheckedChange={(checked) => choose(feature.name, { is_used: checked === true })}
            />
          )}
        </TableCell>
        <TableCell className="font-medium">
          {feature.label}({feature.column})
        </TableCell>
        <TableCell className="text-muted-foreground">{DATA_TYPE_LABELS[feature.data_type]}</TableCell>
        <TableCell>
          {SCALE_LABELS[feature.scale]}{" "}
          <span className="text-xs text-muted-foreground">{VARIABLE_KIND_LABELS[feature.variable_kind]}</span>
        </TableCell>
        <TableCell>{feature.missing_count === null ? "—" : `${feature.missing_count}건 · ${feature.missing_rate}%`}</TableCell>
        <TableCell>
          {feature.outlier_count === null ? (
            "—"
          ) : (
            <>
              {feature.outlier_count}건
              <span className="block text-xs text-muted-foreground">
                {feature.lower_bound} 미만 · {feature.upper_bound} 초과
              </span>
            </>
          )}
        </TableCell>
        <TableCell>
          {/* 방법이 하나뿐이면 고정 글자(정답 컬럼은 굵게), 여러 개면 사람이 고르는 셀렉트 */}
          {feature.treatment_options.length === 1 && onlyOption ? (
            <span className={feature.is_target ? "font-semibold text-foreground" : undefined}>{onlyOption.label}</span>
          ) : (
            <NativeSelect
              size="sm"
              aria-label={`${feature.label} 처리 방법`}
              value={choice?.treatment ?? ""}
              disabled={!isUsed}
              onChange={(event) => choose(feature.name, { treatment: event.target.value })}
            >
              {choice?.treatment === "" && (
                <NativeSelectOption value="" disabled>
                  방법 선택
                </NativeSelectOption>
              )}
              {feature.treatment_options.map(({ value, label }) => (
                <NativeSelectOption key={value} value={value}>
                  {label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          )}
        </TableCell>
      </TableRow>
    );
  }

  // 접힌 상태: 고른 규칙 한 줄 요약과 "규칙 수정" 버튼
  if (collapsed) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {excludedLabels.length === 0
              ? "모든 피처 유지"
              : `선택 피처 ${selectedCount}개 · 제외 ${excludedCount}개 (${excludedLabels.join(", ")})`}
          </p>
          <Button variant="outline" size="sm" onClick={() => setCollapsed(false)}>
            규칙 수정
          </Button>
        </div>
        {renderResult()}
      </div>
    );
  }

  // 03 전처리 결과 (적용 후): 적용 전에는 안내 문구, 적용 후에는 결과 화면
  function renderResult() {
    return (
      <section id="preprocess-result" className="flex scroll-mt-8 flex-col gap-4 border-t pt-6">
        <h3 className="text-lg font-bold">03 전처리 결과</h3>
        {result ? (
          <PreprocessResultView key={resultVersion} result={result} scaleNotes={scaleNotes} />
        ) : (
          <p className="text-sm text-muted-foreground">위에서 피처와 처리 방법을 고른 뒤 전처리 적용을 누르세요.</p>
        )}
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        검색 조건과 관계없이 train.csv 전체를 사용합니다. 나이와 운임은 결측을 뺀 값 중 Q1 − 1.5 × IQR 미만 또는 Q3 + 1.5 × IQR 초과를
        이상치 후보로 표시합니다. IQR은 3사분위수와 1사분위수의 차이입니다.
      </p>
      <ScaleGuide />

      {/* 선택 요약과 일괄 선택 도구 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          원본 {originals.length}개 · <span className="font-semibold text-foreground">선택 피처 {selectedCount}개</span> · 제외{" "}
          {excludedCount}개 · 정답 {targetCount}개
        </p>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={selectAll}>
            전체 선택
          </Button>
          <Button variant="outline" size="sm" onClick={() => setChoices(recommendedChoices(features))}>
            추천 선택
          </Button>
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Checkbox checked={hideExcluded} onCheckedChange={(checked) => setHideExcluded(checked === true)} />
            제외된 컬럼 숨기기
          </label>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-12">사용</TableHead>
              <TableHead>컬럼</TableHead>
              <TableHead>자료형</TableHead>
              <TableHead>측정 척도</TableHead>
              <TableHead>결측 건수·비율</TableHead>
              <TableHead>이상치 후보</TableHead>
              <TableHead>처리 방법</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleRows("original").map(renderRow)}
            <>
              {/* 파생 피처 묶음 제목 줄 */}
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableCell colSpan={COLUMN_COUNT}>
                  <span className="font-semibold">파생 피처 · {derivedSelectedCount}개 선택</span>
                  <span className="ml-3 text-xs text-muted-foreground">연습용 선택입니다. 전처리 결과에는 반영되지 않습니다.</span>
                </TableCell>
              </TableRow>
              {visibleRows("derived").map(renderRow)}
            </>
          </TableBody>
        </Table>
      </div>

      <p className="text-sm text-muted-foreground">
        추천 선택은 승객 번호, 이름, 승차권 번호, 객실 번호를 제외합니다. 체크를 해제한 열은 학습 입력과 결과 표에서 빠지며 원본은 유지됩니다.
      </p>

      <div className="flex items-center justify-end gap-3">
        {applyError && <p className="text-sm text-destructive">{applyError}</p>}
        <Button onClick={applyPreprocess} disabled={applying}>
          {applying ? "적용 중…" : "전처리 적용"}
        </Button>
      </div>

      {renderResult()}
    </div>
  );
}
