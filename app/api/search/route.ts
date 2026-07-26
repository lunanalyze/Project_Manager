import { NextRequest, NextResponse } from "next/server";
import { searchAll } from "@/lib/search";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const q = sp.get("q") ?? "";
  const includeThinking = sp.get("thinking") === "1";
  const includeTools = sp.get("tools") === "1";
  const result = await searchAll(q, { includeThinking, includeTools });
  return NextResponse.json(result);
}
