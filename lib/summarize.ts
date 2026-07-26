import Anthropic from "@anthropic-ai/sdk";
import { ChatMessage, ParsedSession } from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any */

function truncate(s: string, max: number): string {
  s = s.replace(/\s+/g, " ").trim();
  return s.length > max ? s.slice(0, max) + "…" : s;
}

/** 메시지 배열을 요약용 축약 transcript 로 변환 */
export function buildTranscript(messages: ChatMessage[], budget = 48000): string {
  const lines: string[] = [];
  for (const m of messages) {
    if (m.isMeta || m.role === "system") continue;
    for (const b of m.blocks) {
      if (b.kind === "text" && b.text.trim()) {
        const who = m.role === "user" ? "사용자" : "Claude";
        lines.push(`[${who}] ${truncate(b.text, 600)}`);
      } else if (b.kind === "tool_use") {
        const inp =
          typeof (b.input as any)?.command === "string"
            ? (b.input as any).command
            : typeof (b.input as any)?.file_path === "string"
              ? (b.input as any).file_path
              : "";
        lines.push(`[도구:${b.name}] ${truncate(String(inp), 160)}`);
      } else if (b.kind === "tool_result" && b.text.trim()) {
        lines.push(`[결과] ${truncate(b.text, 200)}`);
      }
    }
  }
  let out = lines.join("\n");
  if (out.length > budget) out = out.slice(0, budget) + "\n…(이하 생략)";
  return out;
}

const SYSTEM = `당신은 개발 세션 기록을 요약하는 도우미입니다. Claude Code와 사용자의 대화 transcript를 읽고 한국어로 간결하게 요약하세요.

다음 세 항목을 마크다운 불릿으로 정리하세요:
- **한 줄 요약**: 이 세션에서 한 일을 한 문장으로.
- **주요 작업/변경**: 무엇을 만들거나 고쳤는지, 핵심 결정 3~6개.
- **결과/현재 상태**: 완료 여부, 남은 일, 특이사항.

추측을 남발하지 말고 transcript에 있는 내용만 근거로 하세요. 전체 200단어 이내.`;

export interface SummaryResult {
  text: string;
  model: string;
}

export async function generateSummary(
  parsed: ParsedSession,
): Promise<SummaryResult> {
  const model = process.env.PM_SUMMARY_MODEL || "claude-opus-4-8";
  const transcript = buildTranscript(parsed.messages);
  const client = new Anthropic(); // env / ant profile 에서 자격증명 자동 해석

  const resp = await client.messages.create({
    model,
    max_tokens: 1500,
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: `세션 제목: ${parsed.meta.title}\n작업 경로: ${parsed.meta.cwd}\n\n--- transcript ---\n${transcript}`,
      },
    ],
  });

  const text = resp.content
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("")
    .trim();

  return { text, model };
}
