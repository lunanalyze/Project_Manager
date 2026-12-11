import fs from "node:fs/promises";
import path from "node:path";

/**
 * project-map 스킬 산출물: 대상 프로젝트 본인 폴더의 `docs/project-map.html`.
 * Project_Manager는 프로젝트 cwd 기준으로 이 파일을 찾아 webui에서 조회한다.
 * (단일 원본 규약: Claude_Manager/skills/project-map/SKILL.md)
 */
const REL_PATH = ["docs", "project-map.html"] as const;

/**
 * Windows 경로(`C:\path\to\project`)를 WSL 마운트 경로(`/mnt/c/path/to/project`)로 변환.
 * 이미 POSIX 경로면 백슬래시만 정리해 그대로 반환.
 * Windows에서 돌린 프로젝트는 jsonl cwd 가 드라이브 경로라 이 변환이 필요하다.
 */
export function toWslPath(p: string): string {
  const m = /^([A-Za-z]):[\\/](.*)$/.exec(p);
  if (m) {
    const drive = m[1].toLowerCase();
    const rest = m[2].replace(/\\/g, "/");
    return `/mnt/${drive}/${rest}`;
  }
  return p.replace(/\\/g, "/");
}

/** cwd 기준 project-map.html 의 실제(WSL) 파일 경로 */
export function projectMapFsPath(cwd: string): string {
  return path.join(toWslPath(cwd), ...REL_PATH);
}

/** project-map.html 이 있으면 mtime(ISO), 없으면 null */
export async function projectMapMtime(cwd: string): Promise<string | null> {
  try {
    const st = await fs.stat(projectMapFsPath(cwd));
    return st.isFile() ? st.mtime.toISOString() : null;
  } catch {
    return null;
  }
}

/** project-map.html 내용(HTML 문자열). 없으면 null */
export async function readProjectMap(cwd: string): Promise<string | null> {
  try {
    return await fs.readFile(projectMapFsPath(cwd), "utf8");
  } catch {
    return null;
  }
}
