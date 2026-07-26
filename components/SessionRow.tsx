import Link from "next/link";
import { SessionMeta } from "@/lib/types";
import type { SessionSidecar } from "@/lib/store";
import {
  compactNumber,
  durationLabel,
  relativeTime,
  shortModel,
  totalTokens,
} from "@/lib/format";
import { Badge } from "./ui/Badge";

export function SessionRow({
  s,
  sidecar,
}: {
  s: SessionMeta;
  sidecar?: SessionSidecar;
}) {
  return (
    <Link
      href={`/projects/${encodeURIComponent(
        s.projectDir,
      )}/${encodeURIComponent(s.sessionId)}`}
      className="block rounded-lg border p-3.5 transition-colors hover:border-primary/50 hover:bg-muted/30"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            {sidecar?.starred && <span title="북마크됨">⭐</span>}
            <span className="truncate font-medium">{s.title}</span>
          </div>
          {sidecar?.summary && (
            <div className="mt-1 line-clamp-2 text-xs text-muted-foreground">
              {sidecar.summary.text.replace(/[#*`\-]/g, " ").replace(/\s+/g, " ").trim()}
            </div>
          )}
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            {s.model && <Badge variant="primary">{shortModel(s.model)}</Badge>}
            {s.gitBranch && <Badge variant="outline">⎇ {s.gitBranch}</Badge>}
            {s.hasSidechain && <Badge>🤖</Badge>}
            {(sidecar?.tags ?? []).map((t) => (
              <Badge key={t} variant="secondary">
                {t}
              </Badge>
            ))}
            <span>{s.messageCount} 메시지</span>
            <span>· {s.toolUseCount} 도구</span>
            <span>· {compactNumber(totalTokens(s.tokens))} 토큰</span>
            {durationLabel(s.startedAt, s.endedAt) && (
              <span>· {durationLabel(s.startedAt, s.endedAt)}</span>
            )}
          </div>
        </div>
        <div className="shrink-0 text-right text-xs text-muted-foreground">
          {relativeTime(s.endedAt || s.mtime)}
        </div>
      </div>
    </Link>
  );
}
