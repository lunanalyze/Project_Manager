import os from "node:os";
import path from "node:path";

/**
 * Claude Code transcript 루트 디렉토리들.
 * 우선순위: CLAUDE_PROJECTS_DIRS(콤마구분) > CLAUDE_PROJECTS_DIR(단일) > 기본 WSL 홈.
 * 여러 루트(WSL + Windows /mnt/c 등)를 병합해서 본다.
 */
function resolveRoots(): string[] {
  const multi = process.env.CLAUDE_PROJECTS_DIRS;
  if (multi) {
    const roots = multi
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (roots.length) return roots;
  }
  const single = process.env.CLAUDE_PROJECTS_DIR;
  if (single) return [single];
  return [path.join(os.homedir(), ".claude", "projects")];
}

export const PROJECTS_DIRS = resolveRoots();
/** 하위 호환: 첫 번째 루트 */
export const PROJECTS_DIR = PROJECTS_DIRS[0];

export type SourceLabel = "WSL" | "Windows";

/**
 * 루트 경로가 어느 환경 소스인지 판별.
 * `/mnt/<drive>/...`(WSL에서 마운트한 Windows 드라이브) → Windows, 그 외 → WSL.
 */
export function sourceLabelForRoot(root: string): SourceLabel {
  return /^\/mnt\/[a-z]\//i.test(root) ? "Windows" : "WSL";
}

/** 소스 표시용 순서 (섹션 정렬) */
export const SOURCE_ORDER: SourceLabel[] = ["WSL", "Windows"];

/**
 * 인코딩된 폴더명을 표시 이름으로 (best-effort 폴백).
 * 실제 cwd 는 jsonl cwd 필드에서 얻는 것이 정확하다.
 */
export function decodeProjectDir(dirName: string): string {
  const trimmed = dirName.replace(/^-/, "");
  return "/" + trimmed.replace(/-/g, "/");
}

export { baseName } from "./format";
