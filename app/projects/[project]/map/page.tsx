import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjectCwd } from "@/lib/projects";
import { projectMapMtime } from "@/lib/projectMap";
import { baseName } from "@/lib/paths";
import { formatDate } from "@/lib/format";
import { SetCurrentProject } from "@/components/SetCurrentProject";
import { Card } from "@/components/ui/Card";

export const dynamic = "force-dynamic";

export default async function ProjectMapPage({
  params,
}: {
  params: { project: string };
}) {
  const projectDir = decodeURIComponent(params.project);
  const cwd = await getProjectCwd(projectDir);
  if (!cwd) notFound();

  const mtime = await projectMapMtime(cwd);
  const src = `/api/project-map?project=${encodeURIComponent(projectDir)}`;

  return (
    <div className="space-y-4">
      <SetCurrentProject name={baseName(cwd)} />

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <div className="text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            대시보드
          </Link>{" "}
          /{" "}
          <Link
            href={`/projects/${encodeURIComponent(projectDir)}`}
            className="hover:text-foreground"
          >
            {baseName(cwd)}
          </Link>{" "}
          / <span className="text-foreground">구조 맵</span>
        </div>
        {mtime && (
          <a
            href={src}
            target="_blank"
            rel="noreferrer"
            className="text-primary hover:underline"
          >
            새 탭에서 열기 ↗
          </a>
        )}
      </div>

      {mtime ? (
        <>
          <div className="text-xs text-muted-foreground">
            생성 {formatDate(mtime)} ·{" "}
            <span className="font-mono">{cwd}/docs/project-map.html</span>
          </div>
          <iframe
            src={src}
            title="프로젝트 구조 맵"
            className="h-[82vh] w-full rounded-lg border bg-card"
          />
        </>
      ) : (
        <Card className="p-8 text-center text-sm text-muted-foreground">
          <p className="mb-2 font-medium text-foreground">
            아직 구조 맵이 생성되지 않았습니다.
          </p>
          <p>
            해당 프로젝트에서{" "}
            <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">
              /project-map
            </code>{" "}
            을 실행하면 <span className="font-mono">docs/project-map.html</span>{" "}
            이 만들어지고 여기서 바로 보입니다.
          </p>
        </Card>
      )}
    </div>
  );
}
