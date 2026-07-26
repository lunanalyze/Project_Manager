import fs from "node:fs/promises";
import path from "node:path";

/**
 * 사이드카 저장소 — jsonl 은 읽기 전용이므로 사용자 부가 데이터(태그/북마크/메모/
 * 요약 캐시)는 별도 JSON 파일에 보관한다. 세션 id 를 키로 사용.
 */

export interface SessionSummary {
  text: string;
  generatedAt: string;
  model: string;
  /** 요약 생성 시점의 세션 크기(byte) — 변경 감지용 */
  sourceSize: number;
}

export interface SessionSidecar {
  starred?: boolean;
  tags?: string[];
  note?: string;
  summary?: SessionSummary;
}

interface SidecarFile {
  sessions: Record<string, SessionSidecar>;
}

const DATA_DIR =
  process.env.PM_DATA_DIR || path.join(process.cwd(), "data");
const FILE = path.join(DATA_DIR, "sidecar.json");

let cache: SidecarFile | null = null;

async function load(): Promise<SidecarFile> {
  if (cache) return cache;
  try {
    const raw = await fs.readFile(FILE, "utf8");
    cache = JSON.parse(raw);
  } catch {
    cache = { sessions: {} };
  }
  if (!cache!.sessions) cache!.sessions = {};
  return cache!;
}

async function persist(data: SidecarFile) {
  cache = data;
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(data, null, 2), "utf8");
}

export async function getSidecar(
  sessionId: string,
): Promise<SessionSidecar> {
  const data = await load();
  return data.sessions[sessionId] ?? {};
}

export async function getAllSidecar(): Promise<Record<string, SessionSidecar>> {
  const data = await load();
  return data.sessions;
}

/** 부분 갱신 (undefined 필드는 유지, null 로 넘기면 삭제) */
export async function patchSidecar(
  sessionId: string,
  patch: Partial<SessionSidecar>,
): Promise<SessionSidecar> {
  const data = await load();
  const cur = data.sessions[sessionId] ?? {};
  const next: SessionSidecar = { ...cur, ...patch };
  // 빈 값 정리
  if (next.tags && next.tags.length === 0) delete next.tags;
  if (next.note != null && next.note.trim() === "") delete next.note;
  if (next.starred === false) delete next.starred;
  data.sessions[sessionId] = next;
  await persist(data);
  return next;
}

export async function setSummary(
  sessionId: string,
  summary: SessionSummary,
): Promise<void> {
  const data = await load();
  const cur = data.sessions[sessionId] ?? {};
  cur.summary = summary;
  data.sessions[sessionId] = cur;
  await persist(data);
}
