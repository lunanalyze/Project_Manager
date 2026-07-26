"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";

const KEY = "pm-autorefresh";
const INTERVALS = [3, 5, 10, 30]; // 초

/**
 * 진행 중인 세션을 실시간 반영하기 위한 자동 새로고침 토글.
 * router.refresh() 로 서버 컴포넌트만 다시 실행 → 새 메시지가 스트리밍되고
 * 클라이언트 상태(스크롤·펼침)는 유지된다.
 */
export function AutoRefresh() {
  const router = useRouter();
  const [on, setOn] = useState(false);
  const [sec, setSec] = useState(5);
  const [tick, setTick] = useState<number | null>(null);
  const busy = useRef(false);

  // 초기값 복원
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const v = JSON.parse(raw);
        if (typeof v.on === "boolean") setOn(v.on);
        if (INTERVALS.includes(v.sec)) setSec(v.sec);
      }
    } catch {
      /* noop */
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ on, sec }));
    } catch {
      /* noop */
    }
  }, [on, sec]);

  useEffect(() => {
    if (!on) return;
    let alive = true;
    const id = setInterval(async () => {
      if (busy.current) return;
      busy.current = true;
      try {
        router.refresh();
        if (alive) setTick(Date.now());
      } finally {
        busy.current = false;
      }
    }, sec * 1000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [on, sec, router]);

  return (
    <div className="flex items-center gap-2 text-xs">
      <button
        type="button"
        onClick={() => setOn((v) => !v)}
        aria-pressed={on}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-medium transition-colors",
          on
            ? "border-primary/30 bg-primary/10 text-primary"
            : "text-muted-foreground hover:bg-muted",
        )}
      >
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            on ? "animate-pulse bg-primary" : "bg-muted-foreground/40",
          )}
        />
        {on ? "실시간 켜짐" : "실시간 꺼짐"}
      </button>

      <select
        value={sec}
        onChange={(e) => setSec(Number(e.target.value))}
        disabled={!on}
        aria-label="새로고침 간격"
        className="rounded-md border bg-background px-1.5 py-1 text-muted-foreground disabled:opacity-50"
      >
        {INTERVALS.map((s) => (
          <option key={s} value={s}>
            {s}초마다
          </option>
        ))}
      </select>

      <button
        type="button"
        onClick={() => {
          router.refresh();
          setTick(Date.now());
        }}
        className="rounded-md border px-2 py-1 text-muted-foreground hover:bg-muted"
        title="지금 새로고침"
      >
        ↻ 지금
      </button>

      {tick && (
        <span className="tabular-nums text-muted-foreground/70">
          갱신 {new Date(tick).toLocaleTimeString("ko-KR", { hour12: false })}
        </span>
      )}
    </div>
  );
}
