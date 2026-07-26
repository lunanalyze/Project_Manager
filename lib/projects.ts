import fs from "node:fs/promises";
import path from "node:path";
import { PROJECTS_DIRS, baseName, sourceLabelForRoot } from "./paths";
import { parseSessionFile } from "./parser";
import { projectMapMtime } from "./projectMap";
import {
  ParsedSession,
  ProjectSummary,
  SessionMeta,
  TokenTotals,
  emptyTokens,
} from "./types";

/* mtime 기반 메타 캐시 — 변경된 파일만 재파싱 */
interface CacheEntry {
  mtimeMs: number;
  size: number;
  meta: SessionMeta;
}
const metaCache = new Map<string, CacheEntry>();

async function safeStat(p: string) {
  try {
    return await fs.stat(p);
  } catch {
    return null;
  }
}

/** 모든 루트에서 .jsonl 을 가진 프로젝트 폴더명(중복 제거) */
export async function listProjectDirs(): Promise<string[]> {
  const names = new Set<string>();
  for (const root of PROJECTS_DIRS) {
    let dirents;
    try {
      dirents = await fs.readdir(root, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const d of dirents) {
      if (!d.isDirectory()) continue;
      try {
        const files = await fs.readdir(path.join(root, d.name));
        if (files.some((f) => f.endsWith(".jsonl"))) names.add(d.name);
      } catch {
        /* skip */
      }
    }
  }
  return [...names];
}

interface FileRef {
  file: string;
  mtimeMs: number;
  size: number;
}

/**
 * 한 프로젝트(폴더명)의 세션 파일들을 모든 루트에서 모아 sessionId 로 dedup.
 * 같은 세션이 여러 루트에 있으면 최신(mtime) 파일을 채택.
 */
export async function getSessionFiles(
  projectDir: string,
): Promise<Map<string, FileRef>> {
  const map = new Map<string, FileRef>();
  for (const root of PROJECTS_DIRS) {
    const dir = path.join(root, projectDir);
    let files: string[];
    try {
      files = await fs.readdir(dir);
    } catch {
      continue;
    }
    for (const f of files) {
      if (!f.endsWith(".jsonl")) continue;
      const sessionId = f.replace(/\.jsonl$/, "");
      const file = path.join(dir, f);
      const st = await safeStat(file);
      if (!st) continue;
      const prev = map.get(sessionId);
      if (!prev || st.mtimeMs > prev.mtimeMs) {
        map.set(sessionId, { file, mtimeMs: st.mtimeMs, size: st.size });
      }
    }
  }
  return map;
}

async function metaForFile(
  projectDir: string,
  ref: FileRef,
): Promise<SessionMeta | null> {
  const cached = metaCache.get(ref.file);
  if (cached && cached.mtimeMs === ref.mtimeMs && cached.size === ref.size) {
    return cached.meta;
  }
  const parsed = await parseSessionFile(projectDir, ref.file, false);
  metaCache.set(ref.file, {
    mtimeMs: ref.mtimeMs,
    size: ref.size,
    meta: parsed.meta,
  });
  return parsed.meta;
}

function activityTime(m: SessionMeta): number {
  const t = m.endedAt || m.mtime;
  return t ? new Date(t).getTime() : 0;
}

/** 한 프로젝트의 모든 세션 메타 (최근 활동 내림차순, 루트 병합) */
export async function getProjectSessions(
  projectDir: string,
): Promise<SessionMeta[]> {
  const files = await getSessionFiles(projectDir);
  const metas = (
    await Promise.all(
      [...files.values()].map((ref) => metaForFile(projectDir, ref)),
    )
  ).filter((m): m is SessionMeta => m !== null);
  metas.sort((a, b) => activityTime(b) - activityTime(a));
  return metas;
}

function sumTokens(target: TokenTotals, t: TokenTotals) {
  target.input += t.input;
  target.output += t.output;
  target.cacheRead += t.cacheRead;
  target.cacheCreation += t.cacheCreation;
}

/** 어느 루트든 memory/ 폴더가 있으면 true */
async function projectHasMemory(projectDir: string): Promise<boolean> {
  for (const root of PROJECTS_DIRS) {
    if (await safeStat(path.join(root, projectDir, "memory"))) return true;
  }
  return false;
}

/** 이 프로젝트(.jsonl 보유)가 존재하는 소스 라벨 목록 (WSL/Windows) */
async function projectSources(projectDir: string): Promise<string[]> {
  const labels: string[] = [];
  for (const root of PROJECTS_DIRS) {
    let files: string[];
    try {
      files = await fs.readdir(path.join(root, projectDir));
    } catch {
      continue;
    }
    if (files.some((f) => f.endsWith(".jsonl"))) {
      const label = sourceLabelForRoot(root);
      if (!labels.includes(label)) labels.push(label);
    }
  }
  return labels;
}

export async function listProjects(): Promise<ProjectSummary[]> {
  const dirs = await listProjectDirs();
  const summaries = await Promise.all(
    dirs.map(async (projectDir): Promise<ProjectSummary> => {
      const sessions = await getProjectSessions(projectDir);
      const tokens = emptyTokens();
      let messageCount = 0;
      let toolUseCount = 0;
      let first: string | null = null;
      let last: string | null = null;
      let cwd = "";
      for (const s of sessions) {
        sumTokens(tokens, s.tokens);
        messageCount += s.messageCount;
        toolUseCount += s.toolUseCount;
        if (!cwd) cwd = s.cwd;
        if (s.startedAt && (!first || s.startedAt < first)) first = s.startedAt;
        const end = s.endedAt || s.mtime;
        if (end && (!last || end > last)) last = end;
      }
      const [hasMemory, sources, mapMtime] = await Promise.all([
        projectHasMemory(projectDir),
        projectSources(projectDir),
        cwd ? projectMapMtime(cwd) : Promise.resolve(null),
      ]);
      return {
        projectDir,
        cwd,
        displayName: cwd ? baseName(cwd) : projectDir,
        sessionCount: sessions.length,
        messageCount,
        toolUseCount,
        tokens,
        firstActivity: first,
        lastActivity: last,
        hasMemory,
        sources,
        hasProjectMap: mapMtime !== null,
      };
    }),
  );
  summaries.sort(
    (a, b) =>
      new Date(b.lastActivity || 0).getTime() -
      new Date(a.lastActivity || 0).getTime(),
  );
  return summaries;
}

/** 모든 프로젝트의 세션 메타 평탄화 (타임라인/검색용) */
export async function listAllSessions(): Promise<SessionMeta[]> {
  const dirs = await listProjectDirs();
  const all: SessionMeta[] = [];
  for (const d of dirs) all.push(...(await getProjectSessions(d)));
  all.sort((a, b) => activityTime(b) - activityTime(a));
  return all;
}

/** 전체 집계 (대시보드 상단 통계) */
export async function globalStats() {
  const projects = await listProjects();
  const tokens = emptyTokens();
  let sessionCount = 0;
  let messageCount = 0;
  let toolUseCount = 0;
  let last: string | null = null;
  for (const p of projects) {
    sumTokens(tokens, p.tokens);
    sessionCount += p.sessionCount;
    messageCount += p.messageCount;
    toolUseCount += p.toolUseCount;
    if (p.lastActivity && (!last || p.lastActivity > last))
      last = p.lastActivity;
  }
  return {
    projectCount: projects.length,
    sessionCount,
    messageCount,
    toolUseCount,
    tokens,
    lastActivity: last,
    projects,
  };
}

/** 프로젝트의 실제 작업 경로(cwd) — 세션 메타에서 추출 (project-map 조회용) */
export async function getProjectCwd(
  projectDir: string,
): Promise<string | null> {
  const files = await getSessionFiles(projectDir);
  for (const ref of files.values()) {
    const meta = await metaForFile(projectDir, ref);
    if (meta?.cwd) return meta.cwd;
  }
  return null;
}

/** 단일 세션 전체 (메시지 포함) — 모든 루트에서 최신 파일 채택 */
export async function getSession(
  projectDir: string,
  sessionId: string,
): Promise<ParsedSession | null> {
  const files = await getSessionFiles(projectDir);
  const ref = files.get(sessionId);
  if (!ref) return null;
  return parseSessionFile(projectDir, ref.file, true);
}
