"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { SearchHit, SearchResult } from "@/lib/search";
import { baseName, formatDate } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";

const whereLabel: Record<string, string> = {
  text: "본문",
  thinking: "사고",
  tool: "도구",
};

function highlight(snippet: string, q: string) {
  if (!q) return snippet;
  const idx = snippet.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0) return snippet;
  return (
    <>
      {snippet.slice(0, idx)}
      <mark className="rounded bg-amber-200 px-0.5 text-black">
        {snippet.slice(idx, idx + q.length)}
      </mark>
      {snippet.slice(idx + q.length)}
    </>
  );
}

export default function SearchPage() {
  const [q, setQ] = useState("");
  const [thinking, setThinking] = useState(false);
  const [tools, setTools] = useState(true);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (q.trim().length < 2) {
      setResult(null);
      return;
    }
    timer.current = setTimeout(async () => {
      setLoading(true);
      const params = new URLSearchParams({
        q,
        thinking: thinking ? "1" : "0",
        tools: tools ? "1" : "0",
      });
      try {
        const res = await fetch(`/api/search?${params}`);
        setResult(await res.json());
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => timer.current && clearTimeout(timer.current);
  }, [q, thinking, tools]);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">검색</h1>

      <div className="space-y-3">
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="모든 세션에서 검색… (2자 이상)"
          className="w-full rounded-lg border bg-background px-4 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={tools}
              onChange={(e) => setTools(e.target.checked)}
            />
            도구 호출/결과 포함
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={thinking}
              onChange={(e) => setThinking(e.target.checked)}
            />
            사고 과정 포함
          </label>
          {loading && <span className="text-muted-foreground">검색 중…</span>}
        </div>
      </div>

      {result && (
        <div className="text-sm text-muted-foreground">
          {result.hits.length}건 {result.truncated && "(상한 도달)"} · 세션{" "}
          {result.scanned}개 스캔
        </div>
      )}

      <div className="space-y-2">
        {result?.hits.map((h: SearchHit, i) => (
          <Link
            key={`${h.sessionId}-${h.uuid}-${i}`}
            href={`/projects/${encodeURIComponent(
              h.projectDir,
            )}/${encodeURIComponent(h.sessionId)}#m-${h.uuid}`}
            className="block rounded-lg border p-3 transition-colors hover:border-primary/50 hover:bg-muted/30"
          >
            <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="outline">📁 {baseName(h.cwd)}</Badge>
              <Badge variant="secondary">{h.role}</Badge>
              <Badge>{whereLabel[h.where]}</Badge>
              <span className="truncate">{h.title}</span>
              <span className="ml-auto">{formatDate(h.timestamp)}</span>
            </div>
            <div className="text-sm leading-relaxed">
              {highlight(h.snippet, q)}
            </div>
          </Link>
        ))}
        {result && result.hits.length === 0 && !loading && (
          <div className="rounded-lg border p-8 text-center text-sm text-muted-foreground">
            결과가 없습니다.
          </div>
        )}
      </div>
    </div>
  );
}
