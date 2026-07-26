"use client";

import { ChatMessage } from "@/lib/types";
import { cn } from "@/lib/cn";
import { formatDate, shortModel } from "@/lib/format";
import { Markdown } from "./Markdown";
import { ThinkingBlock } from "./ThinkingBlock";
import { ToolCall } from "./ToolCall";

interface Props {
  msg: ChatMessage;
  results: Map<string, { text: string; isError: boolean }>;
}

const roleMeta: Record<
  string,
  { label: string; icon: string; container: string; dot: string; label2: string }
> = {
  // 사용자: 음영 버블로 강조
  user: {
    label: "사용자",
    icon: "🧑",
    container: "rounded-lg border border-primary/20 bg-primary/[0.06] px-4 py-3",
    dot: "bg-primary",
    label2: "text-primary",
  },
  // Claude: 열린 흐름 + 왼쪽 강조바(구분선)
  assistant: {
    label: "Claude",
    icon: "🤖",
    container: "border-l-2 border-l-border pl-4 py-0.5",
    dot: "bg-muted-foreground/50",
    label2: "text-foreground/80",
  },
  system: {
    label: "시스템",
    icon: "⚙️",
    container: "border-l-2 border-l-border pl-4 py-0.5 opacity-75",
    dot: "bg-border",
    label2: "text-muted-foreground",
  },
};

export function MessageView({ msg, results }: Props) {
  const rm = roleMeta[msg.role] ?? roleMeta.system;

  return (
    <div
      className={cn(rm.container, msg.isSidechain && "ml-4 opacity-90")}
      id={`m-${msg.uuid}`}
    >
      <div className="mb-1.5 flex items-center gap-2 text-xs text-muted-foreground">
        <span className={cn("h-2 w-2 rounded-full", rm.dot)} />
        <span className={cn("font-semibold", rm.label2)}>{rm.label}</span>
        {msg.isSidechain && (
          <span className="rounded bg-muted px-1 text-[10px]">서브에이전트</span>
        )}
        {msg.model && (
          <span className="rounded bg-muted px-1 text-[10px]">
            {shortModel(msg.model)}
          </span>
        )}
        {msg.timestamp && (
          <span className="ml-auto tabular-nums">
            {formatDate(msg.timestamp)}
          </span>
        )}
      </div>

      <div className="space-y-1">
        {msg.blocks.map((b, i) => {
          switch (b.kind) {
            case "text":
              return b.text.trim() ? (
                <Markdown key={i}>{b.text}</Markdown>
              ) : null;
            case "thinking":
              return <ThinkingBlock key={i} text={b.text} />;
            case "tool_use":
              return (
                <ToolCall
                  key={i}
                  name={b.name}
                  input={b.input}
                  result={results.get(b.id)}
                />
              );
            case "tool_result":
              // 짝지어 렌더되지 않은 고아 결과만 표시
              return results.has(b.toolUseId) ? null : (
                <pre
                  key={i}
                  className="overflow-x-auto scrollbar-thin whitespace-pre-wrap break-words rounded bg-muted p-2 font-mono text-xs"
                >
                  {b.text}
                </pre>
              );
            case "image":
              return (
                <div key={i} className="text-xs text-muted-foreground">
                  🖼️ 이미지 ({b.media ?? "image"})
                </div>
              );
            default:
              return null;
          }
        })}
      </div>
    </div>
  );
}
