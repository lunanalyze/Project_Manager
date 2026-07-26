"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

/**
 * 긴 transcript에서 최상단/최하단으로 빠르게 이동하는 작은 플로팅 네비게이터.
 * 우하단 고정. 스크롤이 거의 없으면 숨긴다.
 */
export function ScrollNav() {
  const [show, setShow] = useState(false);
  const [atTop, setAtTop] = useState(true);
  const [atBottom, setAtBottom] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      setShow(scrollable > 600); // 페이지가 충분히 길 때만 노출
      setAtTop(window.scrollY < 8);
      setAtBottom(window.scrollY >= scrollable - 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  if (!show) return null;

  const scrollTo = (top: number) =>
    window.scrollTo({ top, behavior: "smooth" });

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col overflow-hidden rounded-lg border bg-card/90 shadow-md backdrop-blur">
      <NavBtn
        label="맨 위로"
        disabled={atTop}
        onClick={() => scrollTo(0)}
      >
        ↑
      </NavBtn>
      <span className="h-px bg-border" />
      <NavBtn
        label="맨 아래로"
        disabled={atBottom}
        onClick={() => scrollTo(document.documentElement.scrollHeight)}
      >
        ↓
      </NavBtn>
    </div>
  );
}

function NavBtn({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex h-9 w-9 items-center justify-center text-base text-muted-foreground transition-colors",
        "hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30",
      )}
    >
      {children}
    </button>
  );
}
