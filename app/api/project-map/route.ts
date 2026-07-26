import { NextRequest, NextResponse } from "next/server";
import { getProjectCwd } from "@/lib/projects";
import { readProjectMap } from "@/lib/projectMap";

export const dynamic = "force-dynamic";

/**
 * project-map 스킬 산출물(docs/project-map.html)을 그대로 서빙.
 * 자립형 HTML이라 iframe 으로 격리해 렌더한다. 경로는 URL에서 받지 않고
 * projectDir → cwd(세션 메타) 로만 해석하므로 경로 traversal 위험이 없다.
 */
export async function GET(req: NextRequest) {
  const project = req.nextUrl.searchParams.get("project");
  if (!project) {
    return new NextResponse("missing project", { status: 400 });
  }
  const cwd = await getProjectCwd(project);
  if (!cwd) {
    return new NextResponse("project not found", { status: 404 });
  }
  const html = await readProjectMap(cwd);
  if (html == null) {
    return new NextResponse("project-map not generated", { status: 404 });
  }
  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
