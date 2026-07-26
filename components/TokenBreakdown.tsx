import { TokenTotals } from "@/lib/types";
import { compactNumber } from "@/lib/format";

const PARTS: Array<{ key: keyof TokenTotals; label: string; color: string }> = [
  { key: "input", label: "입력", color: "bg-primary" },
  { key: "output", label: "출력", color: "bg-emerald-500" },
  { key: "cacheRead", label: "캐시 읽기", color: "bg-amber-400" },
  { key: "cacheCreation", label: "캐시 생성", color: "bg-purple-400" },
];

export function TokenBreakdown({ tokens }: { tokens: TokenTotals }) {
  const total =
    tokens.input + tokens.output + tokens.cacheRead + tokens.cacheCreation;
  return (
    <div className="space-y-2">
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
        {PARTS.map((p) => {
          const v = tokens[p.key];
          if (!v || !total) return null;
          return (
            <div
              key={p.key}
              className={p.color}
              style={{ width: `${(v / total) * 100}%` }}
              title={`${p.label}: ${v.toLocaleString()}`}
            />
          );
        })}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {PARTS.map((p) => (
          <span key={p.key} className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${p.color}`} />
            {p.label}{" "}
            <span className="tabular-nums text-foreground">
              {compactNumber(tokens[p.key])}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
