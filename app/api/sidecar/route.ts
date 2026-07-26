import { NextRequest, NextResponse } from "next/server";
import { getSidecar, getAllSidecar, patchSidecar } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get("sessionId");
  if (sessionId) {
    return NextResponse.json(await getSidecar(sessionId));
  }
  return NextResponse.json(await getAllSidecar());
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body?.sessionId || typeof body.sessionId !== "string") {
    return NextResponse.json({ error: "sessionId 필요" }, { status: 400 });
  }
  const patch: Record<string, unknown> = {};
  if ("starred" in body) patch.starred = !!body.starred;
  if ("tags" in body && Array.isArray(body.tags))
    patch.tags = body.tags.map(String).map((t: string) => t.trim()).filter(Boolean);
  if ("note" in body) patch.note = String(body.note ?? "");
  const next = await patchSidecar(body.sessionId, patch);
  return NextResponse.json(next);
}
