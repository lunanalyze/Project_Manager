"use client";

import { useState } from "react";
import type { SessionSidecar } from "@/lib/store";
import { Card } from "./ui/Card";
import { Badge } from "./ui/Badge";
import { Markdown } from "./Markdown";
import { formatDate, shortModel } from "@/lib/format";

interface Props {
  projectDir: string;
  sessionId: string;
  currentSize: number;
  initial: SessionSidecar;
}

export function SessionSidecar({
  projectDir,
  sessionId,
  currentSize,
  initial,
}: Props) {
  const [data, setData] = useState<SessionSidecar>(initial);
  const [tagInput, setTagInput] = useState("");
  const [note, setNote] = useState(initial.note ?? "");
  const [savingNote, setSavingNote] = useState(false);
  const [summarizing, setSummarizing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function patch(body: Record<string, unknown>) {
    const res = await fetch("/api/sidecar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, ...body }),
    });
    if (res.ok) setData(await res.json());
  }

  function toggleStar() {
    const next = !data.starred;
    setData((d) => ({ ...d, starred: next }));
    patch({ starred: next });
  }

  function addTag() {
    const t = tagInput.trim();
    if (!t) return;
    const tags = Array.from(new Set([...(data.tags ?? []), t]));
    setTagInput("");
    setData((d) => ({ ...d, tags }));
    patch({ tags });
  }

  function removeTag(t: string) {
    const tags = (data.tags ?? []).filter((x) => x !== t);
    setData((d) => ({ ...d, tags }));
    patch({ tags });
  }

  async function saveNote() {
    setSavingNote(true);
    await patch({ note });
    setSavingNote(false);
  }

  async function summarize() {
    setSummarizing(true);
    setError(null);
    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectDir, sessionId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "요약 실패");
      } else {
        setData((d) => ({ ...d, summary: json.summary }));
      }
    } catch {
      setError("네트워크 오류");
    } finally {
      setSummarizing(false);
    }
  }

  const summary = data.summary;
  const stale = summary && summary.sourceSize !== currentSize;

  return (
    <Card className="p-4">
      <div className="mb-4 flex items-center gap-2">
        <button
          onClick={toggleStar}
          className="rounded-md border px-2 py-1 text-sm hover:bg-muted"
          aria-label="북마크"
        >
          {data.starred ? "⭐ 북마크됨" : "☆ 북마크"}
        </button>
      </div>

      {/* 태그 */}
      <div className="mb-4">
        <div className="mb-1.5 text-xs font-medium uppercase text-muted-foreground">
          태그
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(data.tags ?? []).map((t) => (
            <button
              key={t}
              onClick={() => removeTag(t)}
              className="group"
              title="클릭하여 삭제"
            >
              <Badge variant="secondary">
                {t}
                <span className="text-muted-foreground group-hover:text-destructive">
                  ✕
                </span>
              </Badge>
            </button>
          ))}
          <input
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
            placeholder="태그 추가…"
            className="w-28 rounded-md border bg-background px-2 py-0.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      </div>

      {/* 메모 */}
      <div className="mb-4">
        <div className="mb-1.5 text-xs font-medium uppercase text-muted-foreground">
          메모
        </div>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onBlur={saveNote}
          rows={3}
          placeholder="이 세션에 대한 메모…"
          className="w-full resize-y rounded-md border bg-background px-2.5 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        {savingNote && (
          <div className="mt-1 text-[11px] text-muted-foreground">저장 중…</div>
        )}
      </div>

      {/* 요약 */}
      <div>
        <div className="mb-1.5 flex items-center gap-2">
          <span className="text-xs font-medium uppercase text-muted-foreground">
            AI 요약
          </span>
          {summary && (
            <Badge variant="outline">{shortModel(summary.model)}</Badge>
          )}
          {stale && <Badge variant="destructive">세션 변경됨</Badge>}
          <button
            onClick={summarize}
            disabled={summarizing}
            className="ml-auto rounded-md border px-2 py-1 text-xs hover:bg-muted disabled:opacity-50"
          >
            {summarizing
              ? "생성 중…"
              : summary
                ? "다시 생성"
                : "요약 생성"}
          </button>
        </div>

        {error && (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 p-2 text-xs text-destructive">
            {error}
          </div>
        )}

        {summary ? (
          <div className="rounded-md border bg-muted/30 p-3">
            <Markdown>{summary.text}</Markdown>
            <div className="mt-2 text-[11px] text-muted-foreground">
              생성 {formatDate(summary.generatedAt)}
            </div>
          </div>
        ) : (
          !error && (
            <p className="text-xs text-muted-foreground">
              아직 요약이 없습니다. “요약 생성”을 눌러 Claude로 이 세션을
              요약하세요.
            </p>
          )
        )}
      </div>
    </Card>
  );
}
