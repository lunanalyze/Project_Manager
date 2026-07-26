import { listAllSessions } from "@/lib/projects";
import { SessionMeta } from "@/lib/types";
import { baseName } from "@/lib/paths";
import { getAllSidecar } from "@/lib/store";
import { SessionRow } from "@/components/SessionRow";

export const dynamic = "force-dynamic";

function dayKey(iso: string | null): string {
  if (!iso) return "날짜 미상";
  const d = new Date(iso);
  return d.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
  });
}

export default async function TimelinePage() {
  const sessions = await listAllSessions();
  const sidecar = await getAllSidecar();

  // 날짜별 그룹 (이미 최신순 정렬)
  const groups: Array<{ day: string; items: SessionMeta[] }> = [];
  for (const s of sessions) {
    const key = dayKey(s.endedAt || s.mtime);
    const last = groups[groups.length - 1];
    if (last && last.day === key) last.items.push(s);
    else groups.push({ day: key, items: [s] });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">타임라인</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          모든 프로젝트의 세션을 시간순으로 ({sessions.length}개)
        </p>
      </div>

      <div className="space-y-8">
        {groups.map((g) => (
          <div key={g.day}>
            <div className="sticky top-14 z-10 -mx-1 mb-2 bg-background/90 px-1 py-1 text-sm font-semibold backdrop-blur">
              {g.day}{" "}
              <span className="font-normal text-muted-foreground">
                · {g.items.length}
              </span>
            </div>
            <div className="space-y-2">
              {g.items.map((s) => (
                <div key={s.sessionId}>
                  <div className="mb-0.5 text-[11px] text-muted-foreground">
                    📁 {baseName(s.cwd)}
                  </div>
                  <SessionRow s={s} sidecar={sidecar[s.sessionId]} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
