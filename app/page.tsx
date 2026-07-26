import { globalStats, listAllSessions } from "@/lib/projects";
import { SOURCE_ORDER } from "@/lib/paths";
import type { ProjectSummary } from "@/lib/types";
import { getAllSidecar } from "@/lib/store";
import { estimateCost } from "@/lib/pricing";
import { compactNumber, formatUsd, relativeTime, totalTokens } from "@/lib/format";
import { StatTile } from "@/components/StatTile";
import { ProjectCard } from "@/components/ProjectCard";
import { SessionRow } from "@/components/SessionRow";
import { TokenBreakdown } from "@/components/TokenBreakdown";
import { Card } from "@/components/ui/Card";

export const dynamic = "force-dynamic";

/**
 * 프로젝트를 소스(WSL/Windows)별 섹션으로 그룹핑.
 * 두 소스에 모두 있는 프로젝트는 각 섹션에 함께 나타난다.
 * 이미 활동순으로 정렬된 배열을 filter 하므로 섹션 내 정렬은 유지된다.
 */
function projectGroups(projects: ProjectSummary[]) {
  const known = SOURCE_ORDER.map((label) => ({
    label,
    projects: projects.filter((p) => p.sources.includes(label)),
  }));
  // SOURCE_ORDER 에 없는 소스(향후 확장)도 누락 없이 노출
  const extraLabels = [
    ...new Set(
      projects.flatMap((p) => p.sources).filter((s) => !SOURCE_ORDER.includes(s as never)),
    ),
  ];
  const extra = extraLabels.map((label) => ({
    label,
    projects: projects.filter((p) => p.sources.includes(label)),
  }));
  // 소스 정보가 전혀 없는 경우(엣지) 대비 폴백
  const none = projects.filter((p) => p.sources.length === 0);
  const fallback = none.length ? [{ label: "기타", projects: none }] : [];
  return [...known, ...extra, ...fallback].filter((g) => g.projects.length > 0);
}

export default async function Dashboard() {
  const stats = await globalStats();
  const cost = estimateCost(stats.tokens, null);
  const sidecar = await getAllSidecar();
  const starredIds = new Set(
    Object.entries(sidecar)
      .filter(([, v]) => v.starred)
      .map(([id]) => id),
  );
  const bookmarked = starredIds.size
    ? (await listAllSessions()).filter((s) => starredIds.has(s.sessionId))
    : [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">대시보드</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Claude Code 세션 기록 · 마지막 활동 {relativeTime(stats.lastActivity)}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="프로젝트" value={stats.projectCount} />
        <StatTile label="세션" value={stats.sessionCount} />
        <StatTile label="메시지" value={compactNumber(stats.messageCount)} />
        <StatTile
          label="도구 호출"
          value={compactNumber(stats.toolUseCount)}
        />
      </div>

      <Card className="p-5">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-semibold">토큰 사용량</h2>
          <div className="text-right">
            <div className="text-xl font-semibold tabular-nums">
              {compactNumber(totalTokens(stats.tokens))}
            </div>
            <div className="text-xs text-muted-foreground" title="추정치">
              추정 비용 {formatUsd(cost)}
            </div>
          </div>
        </div>
        <TokenBreakdown tokens={stats.tokens} />
        <p className="mt-3 text-[11px] text-muted-foreground">
          ⚠️ 비용은 lib/pricing.ts 의 추정 단가 기준이며 실제 청구액과 다를 수
          있습니다.
        </p>
      </Card>

      {bookmarked.length > 0 && (
        <div>
          <h2 className="mb-3 font-semibold">⭐ 북마크한 세션</h2>
          <div className="space-y-2">
            {bookmarked.map((s) => (
              <SessionRow
                key={s.sessionId}
                s={s}
                sidecar={sidecar[s.sessionId]}
              />
            ))}
          </div>
        </div>
      )}

      <div className="space-y-6">
        <h2 className="font-semibold">
          프로젝트{" "}
          <span className="text-sm font-normal text-muted-foreground">
            ({stats.projects.length})
          </span>
        </h2>
        {stats.projects.length === 0 ? (
          <Card className="p-8 text-center text-sm text-muted-foreground">
            세션 기록이 없습니다. ~/.claude/projects 를 확인하세요.
          </Card>
        ) : (
          projectGroups(stats.projects).map((g) => (
            <section key={g.label}>
              <div className="mb-3 flex items-center gap-2">
                <span className="text-base">{g.label === "Windows" ? "🪟" : "🐧"}</span>
                <h3 className="text-sm font-semibold">{g.label}</h3>
                <span className="text-xs text-muted-foreground">
                  ({g.projects.length})
                </span>
                <span className="h-px flex-1 bg-border" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {g.projects.map((p) => (
                  <ProjectCard key={p.projectDir} project={p} />
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
