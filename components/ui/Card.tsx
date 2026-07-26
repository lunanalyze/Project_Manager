import { cn } from "@/lib/cn";

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        // UI 표준 card: "elevated" — 옅은 테두리 + 부드러운 그림자
        "rounded-lg border border-border/60 bg-card text-card-foreground shadow-[0_6px_18px_-6px_rgb(15_23_42_/_0.18)]",
        className,
      )}
    >
      {children}
    </div>
  );
}
