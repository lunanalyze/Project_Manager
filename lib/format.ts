import { TokenTotals } from "./types";

/** 경로 마지막 세그먼트 (client-safe, node:path 미사용) */
export function baseName(p: string): string {
  if (!p) return p;
  const parts = p.replace(/[/\\]+$/, "").split(/[/\\]/);
  return parts[parts.length - 1] || p;
}

export function compactNumber(n: number): string {
  if (n < 1000) return String(n);
  if (n < 1_000_000) return (n / 1000).toFixed(n < 10_000 ? 1 : 0) + "K";
  return (n / 1_000_000).toFixed(n < 10_000_000 ? 1 : 0) + "M";
}

export function totalTokens(t: TokenTotals): number {
  return t.input + t.output + t.cacheRead + t.cacheCreation;
}

export function formatUsd(n: number): string {
  if (n === 0) return "$0";
  if (n < 0.01) return "<$0.01";
  return "$" + n.toFixed(2);
}

const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * 날짜 포맷 (예: "2026. 07. 01. 오후 05:56").
 * toLocaleString 은 서버(Node ICU)와 브라우저의 로케일 데이터가 달라 "PM" vs "오후"
 * 같은 불일치를 만들어 하이드레이션 에러를 일으킨다. 그래서 로케일에 의존하지 않고
 * 직접 조립해 서버·클라이언트가 항상 같은 문자열을 내도록 한다.
 */
export function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const h = d.getHours();
  const ampm = h < 12 ? "오전" : "오후";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${d.getFullYear()}. ${pad2(d.getMonth() + 1)}. ${pad2(
    d.getDate(),
  )}. ${ampm} ${pad2(h12)}:${pad2(d.getMinutes())}`;
}

export function formatDateShort(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return `${pad2(d.getMonth() + 1)}. ${pad2(d.getDate())}`;
}

export function relativeTime(iso: string | null): string {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "방금";
  if (min < 60) return `${min}분 전`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}시간 전`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${day}일 전`;
  const mon = Math.floor(day / 30);
  if (mon < 12) return `${mon}개월 전`;
  return `${Math.floor(mon / 12)}년 전`;
}

export function durationLabel(
  start: string | null,
  end: string | null,
): string {
  if (!start || !end) return "";
  const ms = new Date(end).getTime() - new Date(start).getTime();
  if (ms <= 0) return "";
  const min = Math.round(ms / 60000);
  if (min < 60) return `${min}분`;
  const hr = Math.floor(min / 60);
  const rem = min % 60;
  return rem ? `${hr}시간 ${rem}분` : `${hr}시간`;
}

/** 모델 id 를 짧은 표시명으로 */
export function shortModel(model: string | null): string {
  if (!model) return "—";
  const m = model.toLowerCase();
  if (m.includes("opus")) return "Opus";
  if (m.includes("sonnet")) return "Sonnet";
  if (m.includes("haiku")) return "Haiku";
  if (m.includes("fable")) return "Fable";
  return model;
}
