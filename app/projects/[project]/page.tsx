import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjectSessions } from "@/lib/projects";
import { baseName, PROJECTS_DIRS } from "@/lib/paths";
import { estimateCost } from "@/lib/pricing";
import { compactNumber, formatUsd, totalTokens } from "@/lib/format";
import { emptyTokens } from "@/lib/types";
import { projectMapMtime } from "@/lib/projectMap";
import { getAllSidecar } from "@/lib/store";
import { SessionRow } from "@/components/SessionRow";
import { StatTile } from "@/components/StatTile";
import { SetCurrentProject } from "@/components/SetCurrentProject";

export const dynamic = "force-dynamic";

export default async function ProjectPage({
  params,
}: {
  params: { project: string };
}) {
  const projectDir = decodeURIComponent(params.project);
  const sessions = await getProjectSessions(projectDir);
  if (sessions.length === 0) notFound();
  const sidecar = await getAllSidecar();

  const cwd = sessions[0].cwd;
  const tokens = emptyTokens();
  let messages = 0;
  let tools = 0;
  for (const s of sessions) {
    tokens.input += s.tokens.input;
    tokens.output += s.tokens.output;
    tokens.cacheRead += s.tokens.cacheRead;
    tokens.cacheCreation += s.tokens.cacheCreation;
    messages += s.messageCount;
    tools += s.toolUseCount;
  }
  const cost = estimateCost(tokens, null);
  const hasMap = (await projectMapMtime(cwd)) !== null;

  return (
    <div className="space-y-6">
      <SetCurrentProject name={baseName(cwd)} />
      <div className="text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          대시보드
        </Link>{" "}
        / <span className="text-foreground">{baseName(cwd)}</span>
      </div>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">{baseName(cwd)}</h1>
          <p className="font-mono text-xs text-muted-foreground">{cwd}</p>
        </div>
        {hasMap && (
          <Link
            href={`/projects/${encodeURIComponent(projectDir)}/map`}
            className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary/20"
          >
            🗺️ 구조 맵
          </Link>
        )}
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="세션" value={sessions.length} />
        <StatTile label="메시지" value={compactNumber(messages)} />
        <StatTile
          label="토큰"
          value={compactNumber(totalTokens(tokens))}
          sub={`추정 ${formatUsd(cost)}`}
        />
        <StatTile label="도구 호출" value={compactNumber(tools)} />
      </div>

      <div>
        <h2 className="mb-3 font-semibold">세션 ({sessions.length})</h2>
        <div className="space-y-2">
          {sessions.map((s) => (
            <SessionRow key={s.sessionId} s={s} sidecar={sidecar[s.sessionId]} />
          ))}
        </div>
      </div>

      <p className="text-[11px] text-muted-foreground">
        데이터 소스({PROJECTS_DIRS.length}): {PROJECTS_DIRS.join("  ·  ")} /{" "}
        {projectDir}
      </p>
    </div>
  );
}
