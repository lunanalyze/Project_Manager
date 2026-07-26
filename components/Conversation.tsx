"use client";

import { useMemo, useState } from "react";
import { ChatMessage } from "@/lib/types";
import { MessageView } from "./MessageView";

export function Conversation({ messages }: { messages: ChatMessage[] }) {
  const [showMeta, setShowMeta] = useState(false);
  const [showThinking, setShowThinking] = useState(true);

  // tool_use_id → 결과 매핑
  const results = useMemo(() => {
    const m = new Map<string, { text: string; isError: boolean }>();
    for (const msg of messages)
      for (const b of msg.blocks)
        if (b.kind === "tool_result")
          m.set(b.toolUseId, { text: b.text, isError: b.isError });
    return m;
  }, [messages]);

  const visible = useMemo(() => {
    return messages.filter((msg) => {
      if (!showMeta && (msg.isMeta || msg.role === "system")) return false;
      // 순수 tool_result 메시지는 짝지어 렌더되므로 숨김
      const onlyPairedResults =
        msg.blocks.length > 0 &&
        msg.blocks.every(
          (b) => b.kind === "tool_result" && results.has(b.toolUseId),
        );
      if (onlyPairedResults) return false;
      // 렌더할 내용이 있는지
      const hasRenderable = msg.blocks.some((b) => {
        if (b.kind === "text") return b.text.trim().length > 0;
        if (b.kind === "thinking") return showThinking && b.text.trim().length > 0;
        return true;
      });
      return hasRenderable;
    });
  }, [messages, showMeta, showThinking, results]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-4 rounded-md border bg-muted/30 px-3 py-2 text-xs">
        <label className="flex cursor-pointer items-center gap-1.5">
          <input
            type="checkbox"
            checked={showThinking}
            onChange={(e) => setShowThinking(e.target.checked)}
          />
          사고 과정 표시
        </label>
        <label className="flex cursor-pointer items-center gap-1.5">
          <input
            type="checkbox"
            checked={showMeta}
            onChange={(e) => setShowMeta(e.target.checked)}
          />
          시스템/메타 메시지 표시
        </label>
        <span className="ml-auto text-muted-foreground">
          {visible.length}개 메시지
        </span>
      </div>

      <div className="space-y-5">
        {visible.map((msg) => (
          <MessageView
            key={msg.uuid}
            msg={
              showThinking
                ? msg
                : { ...msg, blocks: msg.blocks.filter((b) => b.kind !== "thinking") }
            }
            results={results}
          />
        ))}
      </div>
    </div>
  );
}
