"use client";

import { useState } from "react";
import { Markdown } from "./Markdown";

export function ThinkingBlock({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  if (!text.trim()) return null;
  return (
    <div className="my-1.5 rounded-md border border-dashed">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-xs text-muted-foreground hover:bg-muted/40"
      >
        <span>💭</span>
        <span className="font-medium">사고 과정</span>
        <span className="ml-auto">{open ? "숨기기" : "펼치기"}</span>
      </button>
      {open && (
        <div className="border-t px-3 py-2 text-muted-foreground">
          <Markdown>{text}</Markdown>
        </div>
      )}
    </div>
  );
}
