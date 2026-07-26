import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/projects";
import { baseName } from "@/lib/paths";
import { estimateCost } from "@/lib/pricing";
import {
  compactNumber,
  durationLabel,
  formatDate,
  formatUsd,
  shortModel,
  totalTokens,
} from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { Conversation } from "@/components/Conversation";
import { TokenBreakdown } from "@/components/TokenBreakdown";
import { SessionSidecar } from "@/components/SessionSidecar";
import { AutoRefresh } from "@/components/AutoRefresh";
import { ScrollNav } from "@/components/ScrollNav";
import { SetCurrentProject } from "@/components/SetCurrentProject";
import { getSidecar } from "@/lib/store";

// 진행 중인 세션을 실시간 반영하려면 라우트 캐시를 끄고 매 요청마다 다시 파싱한다.
export const dynamic = "force-dynamic";

export default async function SessionPage({
  params,
}: {
  params: { project: string; session: string };
}) {
  const projectDir = decodeURIComponent(params.project);
  const sessionId = decodeURIComponent(params.session);
  const data = await getSession(projectDir, sessionId);
  if (!data) notFound();

  const { meta, messages } = data;
  const cost = estimateCost(meta.tokens, meta.model);
  const sidecar = await getSidecar(sessionId);

  return (
    <div className="space-y-6">
      <SetCurrentProject name={baseName(meta.cwd)} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            대시보드
          </Link>{" "}
          /{" "}
          <Link
            href={`/projects/${encodeURIComponent(projectDir)}`}
            className="hover:text-foreground"
          >
            {baseName(meta.cwd)}
          </Link>{" "}
          / <span className="text-foreground">세션</span>
        </div>
        <AutoRefresh />
      </div>

      <header className="space-y-3">
        <h1 className="text-xl font-semibold leading-snug">{meta.title}</h1>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="outline">{meta.cwd}</Badge>
          {meta.gitBranch && <Badge variant="secondary">⎇ {meta.gitBranch}</Badge>}
          {meta.model && <Badge variant="primary">{shortModel(meta.model)}</Badge>}
          {meta.hasSidechain && <Badge>서브에이전트 포함</Badge>}
          {meta.version && <Badge variant="outline">v{meta.version}</Badge>}
          <span className="font-mono text-muted-foreground">
            {meta.sessionId.slice(0, 8)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <MiniStat label="메시지" value={meta.messageCount} />
          <MiniStat label="도구 호출" value={meta.toolUseCount} />
          <MiniStat
            label="토큰"
            value={compactNumber(totalTokens(meta.tokens))}
          />
          <MiniStat
            label="추정 비용"
            value={formatUsd(cost)}
            title="⚠️ lib/pricing.ts 단가 기준 추정"
          />
        </div>

        <div className="rounded-lg border p-3">
          <TokenBreakdown tokens={meta.tokens} />
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
          <span>시작 {formatDate(meta.startedAt)}</span>
          <span>종료 {formatDate(meta.endedAt)}</span>
          {durationLabel(meta.startedAt, meta.endedAt) && (
            <span>소요 {durationLabel(meta.startedAt, meta.endedAt)}</span>
          )}
        </div>
      </header>

      <SessionSidecar
        projectDir={projectDir}
        sessionId={sessionId}
        currentSize={meta.size}
        initial={sidecar}
      />

      <hr />

      <Conversation messages={messages} />
      <ScrollNav />
    </div>
  );
}

function MiniStat({
  label,
  value,
  title,
}: {
  label: string;
  value: React.ReactNode;
  title?: string;
}) {
  return (
    <div className="rounded-lg border p-3" title={title}>
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="mt-0.5 text-lg font-semibold tabular-nums">{value}</div>
    </div>
  );
}
