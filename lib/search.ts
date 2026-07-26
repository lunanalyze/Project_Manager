import { listProjectDirs, getSessionFiles } from "./projects";
import { parseSessionFile } from "./parser";

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface SearchHit {
  projectDir: string;
  sessionId: string;
  cwd: string;
  title: string;
  role: string;
  uuid: string;
  timestamp: string | null;
  where: "text" | "thinking" | "tool";
  snippet: string;
}

export interface SearchResult {
  hits: SearchHit[];
  scanned: number;
  truncated: boolean;
}

function snippet(text: string, q: string, radius = 90): string {
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0) return text.slice(0, radius * 2);
  const start = Math.max(0, idx - radius);
  const end = Math.min(text.length, idx + q.length + radius);
  return (
    (start > 0 ? "…" : "") +
    text.slice(start, end).replace(/\s+/g, " ").trim() +
    (end < text.length ? "…" : "")
  );
}

export async function searchAll(
  query: string,
  opts: { includeThinking?: boolean; includeTools?: boolean; limit?: number } = {},
): Promise<SearchResult> {
  const q = query.trim();
  const limit = opts.limit ?? 200;
  if (q.length < 2) return { hits: [], scanned: 0, truncated: false };
  const lower = q.toLowerCase();

  const dirs = await listProjectDirs();
  const hits: SearchHit[] = [];
  let scanned = 0;
  let truncated = false;

  outer: for (const dir of dirs) {
    const fileMap = await getSessionFiles(dir);
    for (const ref of fileMap.values()) {
      scanned++;
      const { meta, messages } = await parseSessionFile(dir, ref.file, true);
      for (const m of messages) {
        for (const b of m.blocks) {
          let text = "";
          let where: SearchHit["where"] = "text";
          if (b.kind === "text") {
            text = b.text;
          } else if (b.kind === "thinking") {
            if (!opts.includeThinking) continue;
            text = b.text;
            where = "thinking";
          } else if (b.kind === "tool_use") {
            if (!opts.includeTools) continue;
            text = `${b.name} ${JSON.stringify(b.input)}`;
            where = "tool";
          } else if (b.kind === "tool_result") {
            if (!opts.includeTools) continue;
            text = b.text;
            where = "tool";
          } else {
            continue;
          }
          if (text.toLowerCase().includes(lower)) {
            hits.push({
              projectDir: dir,
              sessionId: meta.sessionId,
              cwd: meta.cwd,
              title: meta.title,
              role: m.role,
              uuid: m.uuid,
              timestamp: m.timestamp,
              where,
              snippet: snippet(text, q),
            });
            if (hits.length >= limit) {
              truncated = true;
              break outer;
            }
          }
        }
      }
    }
  }

  hits.sort((a, b) => (b.timestamp || "").localeCompare(a.timestamp || ""));
  return { hits, scanned, truncated };
}
