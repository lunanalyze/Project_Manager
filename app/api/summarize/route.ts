import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/projects";
import { generateSummary } from "@/lib/summarize";
import { setSummary } from "@/lib/store";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const projectDir = body?.projectDir;
  const sessionId = body?.sessionId;
  if (!projectDir || !sessionId) {
    return NextResponse.json(
      { error: "projectDir, sessionId 필요" },
      { status: 400 },
    );
  }

  const parsed = await getSession(projectDir, sessionId);
  if (!parsed) {
    return NextResponse.json({ error: "세션을 찾을 수 없음" }, { status: 404 });
  }

  try {
    const { text, model } = await generateSummary(parsed);
    const summary = {
      text,
      model,
      generatedAt: new Date().toISOString(),
      sourceSize: parsed.meta.size,
    };
    await setSummary(sessionId, summary);
    return NextResponse.json({ summary });
  } catch (err: unknown) {
    const e = err as { status?: number; name?: string; message?: string };
    // 자격증명 미설정 등 인증 오류를 친절하게 안내
    const authIssue =
      e?.status === 401 ||
      e?.name === "AuthenticationError" ||
      /resolve authentication|api[_ ]?key|authentication/i.test(
        e?.message ?? "",
      );
    if (authIssue) {
      return NextResponse.json(
        {
          error:
            "Claude API 자격증명이 없습니다. ANTHROPIC_API_KEY 를 설정하거나 `ant auth login` 을 실행하세요.",
        },
        { status: 401 },
      );
    }
    return NextResponse.json(
      { error: `요약 실패: ${e?.message ?? "알 수 없는 오류"}` },
      { status: 500 },
    );
  }
}
