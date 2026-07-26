import fs from "node:fs";
import fs_p from "node:fs/promises";
import path from "node:path";
import {
  ChatMessage,
  ContentBlock,
  ParsedSession,
  Role,
  SessionMeta,
  TokenTotals,
  emptyTokens,
} from "./types";
import { PROJECTS_DIR, decodeProjectDir } from "./paths";

/* eslint-disable @typescript-eslint/no-explicit-any */

function firstLine(s: string, max = 120): string {
  const line = s.split("\n").find((l) => l.trim().length > 0) || "";
  const t = line.trim();
  return t.length > max ? t.slice(0, max) + "…" : t;
}

function toText(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((c: any) => (typeof c === "string" ? c : c?.text ?? ""))
      .join("");
  }
  return "";
}

function parseBlocks(content: unknown): ContentBlock[] {
  if (typeof content === "string") {
    return content.length ? [{ kind: "text", text: content }] : [];
  }
  if (!Array.isArray(content)) return [];
  const blocks: ContentBlock[] = [];
  for (const c of content as any[]) {
    if (typeof c === "string") {
      blocks.push({ kind: "text", text: c });
      continue;
    }
    switch (c?.type) {
      case "text":
        blocks.push({ kind: "text", text: c.text ?? "" });
        break;
      case "thinking":
        blocks.push({ kind: "thinking", text: c.thinking ?? c.text ?? "" });
        break;
      case "tool_use":
        blocks.push({
          kind: "tool_use",
          id: c.id ?? "",
          name: c.name ?? "tool",
          input: c.input ?? {},
        });
        break;
      case "tool_result": {
        let text = "";
        if (typeof c.content === "string") text = c.content;
        else if (Array.isArray(c.content))
          text = c.content
            .map((x: any) => (typeof x === "string" ? x : x?.text ?? ""))
            .join("");
        blocks.push({
          kind: "tool_result",
          toolUseId: c.tool_use_id ?? "",
          text,
          isError: !!c.is_error,
        });
        break;
      }
      case "image":
        blocks.push({ kind: "image", media: c.source?.media_type });
        break;
      default:
        blocks.push({ kind: "unknown", raw: c });
    }
  }
  return blocks;
}

function usageFrom(u: any): TokenTotals | null {
  if (!u) return null;
  return {
    input: u.input_tokens ?? 0,
    output: u.output_tokens ?? 0,
    cacheRead: u.cache_read_input_tokens ?? 0,
    cacheCreation: u.cache_creation_input_tokens ?? 0,
  };
}

function addTokens(a: TokenTotals, b: TokenTotals | null) {
  if (!b) return;
  a.input += b.input;
  a.output += b.output;
  a.cacheRead += b.cacheRead;
  a.cacheCreation += b.cacheCreation;
}

interface ParseResult {
  meta: SessionMeta;
  messages: ChatMessage[];
}

/**
 * 세션 jsonl 파일을 파싱한다.
 * @param collectMessages false 면 메타(집계)만 계산하고 messages 는 빈 배열
 */
export function parseSessionContent(
  projectDir: string,
  file: string,
  raw: string,
  stat: { size: number; mtime: Date },
  collectMessages = true,
): ParseResult {
  const sessionId = path.basename(file).replace(/\.jsonl$/, "");
  const messages: ChatMessage[] = [];
  const tokens = emptyTokens();

  let cwd = "";
  let gitBranch: string | null = null;
  let version: string | null = null;
  let slug: string | null = null;
  let title = "";
  let startedAt: string | null = null;
  let endedAt: string | null = null;
  let messageCount = 0;
  let toolUseCount = 0;
  let hasSidechain = false;
  const modelCounts = new Map<string, number>();

  const lines = raw.split("\n");
  for (const ln of lines) {
    if (!ln.trim()) continue;
    let ev: any;
    try {
      ev = JSON.parse(ln);
    } catch {
      continue;
    }

    if (ev.cwd && !cwd) cwd = ev.cwd;
    if (ev.gitBranch && ev.gitBranch !== "HEAD") gitBranch = ev.gitBranch;
    if (ev.version) version = ev.version;
    if (ev.slug) slug = ev.slug;
    if (ev.isSidechain) hasSidechain = true;
    if (ev.timestamp) {
      if (!startedAt) startedAt = ev.timestamp;
      endedAt = ev.timestamp;
    }

    const type = ev.type as string;
    if (type !== "user" && type !== "assistant" && type !== "system") continue;

    const msg = ev.message ?? {};
    const role: Role =
      type === "system" ? "system" : (msg.role as Role) ?? (type as Role);
    const blocks = parseBlocks(msg.content);
    const isMeta = !!ev.isMeta;

    // 모델/토큰 집계 (assistant)
    let usage: TokenTotals | null = null;
    let model: string | null = null;
    if (type === "assistant") {
      usage = usageFrom(msg.usage);
      addTokens(tokens, usage);
      model = msg.model ?? null;
      if (model) modelCounts.set(model, (modelCounts.get(model) ?? 0) + 1);
    }

    // tool_use 카운트
    for (const b of blocks) if (b.kind === "tool_use") toolUseCount++;

    // 실제 대화 메시지 수 (meta/system 제외, 텍스트나 tool 상호작용 있는 것)
    if (!isMeta && (role === "user" || role === "assistant")) {
      const hasContent = blocks.some(
        (b) =>
          (b.kind === "text" && b.text.trim()) ||
          b.kind === "tool_use" ||
          b.kind === "tool_result" ||
          b.kind === "thinking",
      );
      if (hasContent) messageCount++;
    }

    // 제목: 첫 사용자 텍스트 (사이드체인/메타 제외, 명령·시스템성 제외)
    if (
      !title &&
      role === "user" &&
      !isMeta &&
      !ev.isSidechain
    ) {
      const t = toText(msg.content).trim();
      if (t && !t.startsWith("<") && !t.startsWith("Caveat:")) {
        title = firstLine(t);
      }
    }

    if (collectMessages) {
      messages.push({
        uuid: ev.uuid ?? `${messages.length}`,
        parentUuid: ev.parentUuid ?? null,
        role,
        isSidechain: !!ev.isSidechain,
        isMeta,
        timestamp: ev.timestamp ?? null,
        model,
        usage,
        blocks,
      });
    }
  }

  if (!cwd) cwd = decodeProjectDir(projectDir);
  if (!title) title = "(제목 없음)";

  let model: string | null = null;
  let best = 0;
  modelCounts.forEach((n, m) => {
    if (n > best) {
      best = n;
      model = m;
    }
  });

  const meta: SessionMeta = {
    sessionId,
    file,
    projectDir,
    cwd,
    gitBranch,
    version,
    slug,
    title,
    model,
    startedAt,
    endedAt,
    messageCount,
    toolUseCount,
    tokens,
    hasSidechain,
    size: stat.size,
    mtime: stat.mtime.toISOString(),
  };

  return { meta, messages };
}

export async function parseSessionFile(
  projectDir: string,
  file: string,
  collectMessages = true,
): Promise<ParsedSession> {
  const [raw, stat] = await Promise.all([
    fs_p.readFile(file, "utf8"),
    fs_p.stat(file),
  ]);
  return parseSessionContent(projectDir, file, raw, stat, collectMessages);
}

export function parseSessionFileSync(
  projectDir: string,
  file: string,
  collectMessages = true,
): ParsedSession {
  const raw = fs.readFileSync(file, "utf8");
  const stat = fs.statSync(file);
  return parseSessionContent(projectDir, file, raw, stat, collectMessages);
}

export { PROJECTS_DIR };
