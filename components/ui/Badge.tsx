import { cn } from "@/lib/cn";

type Variant = "default" | "secondary" | "outline" | "primary" | "destructive";

const styles: Record<Variant, string> = {
  default: "bg-muted text-muted-foreground",
  secondary: "bg-secondary text-secondary-foreground",
  primary: "bg-primary/10 text-primary",
  destructive: "bg-destructive/10 text-destructive",
  outline: "border text-muted-foreground",
};

export function Badge({
  variant = "default",
  className,
  children,
  title,
}: {
  variant?: Variant;
  className?: string;
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={cn(
        // UI 표준 badge: "soft" — 필(pill) 형태 소프트 칩
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
        styles[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
