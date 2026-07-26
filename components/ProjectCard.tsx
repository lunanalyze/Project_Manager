import Link from "next/link";
import { ProjectSummary } from "@/lib/types";
import { compactNumber, relativeTime, totalTokens } from "@/lib/format";
import { estimateCost } from "@/lib/pricing";
import { formatUsd } from "@/lib/format";
import { Card } from "./ui/Card";
import { Badge } from "./ui/Badge";

export function ProjectCard({ project }: { project: ProjectSummary }) {
  const cost = estimateCost(project.tokens, null);
  return (
    <Link href={`/projects/${encodeURIComponent(project.projectDir)}`}>
      <Card className="h-full p-4 transition-colors hover:border-primary/50 hover:bg-muted/30">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate font-semibold">{project.displayName}</div>
            <div className="truncate font-mono text-xs text-muted-foreground">
              {project.cwd}
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap justify-end gap-1">
            {project.sources.map((s) => (
              <Badge key={s} variant="outline" title={`${s} 소스`}>
                {s === "Windows" ? "🪟" : "🐧"} {s}
              </Badge>
            ))}
            {project.hasProjectMap && (
              <Badge variant="primary" title="구조 맵 있음">
                🗺️ 맵
              </Badge>
            )}
            {project.hasMemory && <Badge variant="secondary">🧠 메모리</Badge>}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <Metric value={project.sessionCount} label="세션" />
          <Metric value={project.messageCount} label="메시지" />
          <Metric value={project.toolUseCount} label="도구" />
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
          <span>{compactNumber(totalTokens(project.tokens))} 토큰</span>
          <span title="추정 비용">{formatUsd(cost)}</span>
          <span>{relativeTime(project.lastActivity)}</span>
        </div>
      </Card>
    </Link>
  );
}

function Metric({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <div className="text-lg font-semibold tabular-nums">{value}</div>
      <div className="text-[11px] text-muted-foreground">{label}</div>
    </div>
  );
}
