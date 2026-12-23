"use client";

import { useEffect, useState } from "react";
import { Save } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";

// /game-lab/routine 응답 (backend game_lab_dto.py의 GameLabRoutine과 같은 모양)
type GameLabRoutine = { content: string | null; updated_at: string | null };

const MAX_LENGTH = 5000;

function errorMessage(reason: unknown) {
  return reason instanceof Error ? reason.message : "요청을 처리하지 못했습니다.";
}

// 루틴 지시문을 불러와 고치고 저장한다
export function RoutineEditor() {
  const [routine, setRoutine] = useState<GameLabRoutine | null>(null);
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    api<GameLabRoutine>("/game-lab/routine").then(
      (loaded) => {
        setRoutine(loaded);
        setContent(loaded.content ?? "");
      },
      (reason: unknown) => setError(errorMessage(reason)),
    );
  }, [attempt]);

  async function save() {
    setSaving(true);
    setError("");
    try {
      const saved = await api<GameLabRoutine>("/game-lab/routine", { content });
      setRoutine(saved);
      setContent(saved.content ?? "");
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setSaving(false);
    }
  }

  if (!routine) {
    if (!error) return <p role="status">불러오는 중…</p>;
    return (
      <div role="alert" className="flex flex-col items-start gap-3">
        <p className="text-destructive">{error}</p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setError("");
            setAttempt((count) => count + 1);
          }}
        >
          다시 시도
        </Button>
      </div>
    );
  }

  const changed = content.trim() !== (routine.content ?? "");

  return (
    <section className="flex flex-col gap-3">
      <Label htmlFor="routine">루틴 지시문</Label>
      <p id="routine-help" className="text-sm text-muted-foreground">
        여기서는 내용을 저장만 합니다. 정해진 시간에 자동으로 실행되지는 않습니다.
      </p>
      <Textarea id="routine" aria-describedby="routine-help" className="min-h-96 leading-relaxed" value={content} maxLength={MAX_LENGTH} disabled={saving} onChange={(event) => setContent(event.target.value)} />
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => void save()} disabled={saving || !changed || !content.trim()}>
          <Save aria-hidden />
          {saving ? "저장하는 중…" : "저장"}
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {changed ? "저장하지 않은 변경이 있습니다." : routine.updated_at && `마지막 저장: ${new Date(routine.updated_at).toLocaleString("ko-KR")}`}
        </p>
        <span className="ml-auto text-sm text-muted-foreground">
          {content.length} / {MAX_LENGTH}
        </span>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
