"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

/* eslint-disable @typescript-eslint/no-explicit-any */

interface Props {
  name: string;
  input: any;
  result?: { text: string; isError: boolean };
}

const TOOL_ICON: Record<string, string> = {
  Bash: "$",
  Read: "📄",
  Write: "✍️",
  Edit: "✏️",
  MultiEdit: "✏️",
  Grep: "🔎",
  Glob: "🔎",
  Task: "🤖",
  Agent: "🤖",
  WebFetch: "🌐",
  WebSearch: "🌐",
  TodoWrite: "✅",
  Skill: "🧩",
};

/** 도구 입력에서 한 줄 요약(헤더용) 추출 */
function headline(name: string, input: any): string {
  if (!input || typeof input !== "object") return "";
  switch (name) {
    case "Bash":
      return input.command ?? "";
    case "Read":
    case "Write":
      return input.file_path ?? "";
    case "Edit":
    case "MultiEdit":
      return input.file_path ?? "";
    case "Grep":
      return input.pattern ?? "";
    case "Glob":
      return input.pattern ?? "";
    case "Task":
    case "Agent":
      return input.description ?? input.subagent_type ?? "";
    case "WebFetch":
      return input.url ?? "";
    case "WebSearch":
      return input.query ?? "";
    case "Skill":
      return input.skill ?? "";
    default: {
      const first = Object.values(input)[0];
      return typeof first === "string" ? first : "";
    }
  }
}

function Mono({ children }: { children: React.ReactNode }) {
  return (
    <pre className="overflow-x-auto scrollbar-thin whitespace-pre-wrap break-words rounded bg-muted p-2 font-mono text-xs leading-relaxed">
      {children}
    </pre>
  );
}

/** 도구별 상세 렌더 */
function ToolBody({ name, input }: { name: string; input: any }) {
  if (name === "Edit" && input?.old_string != null) {
    return (
      <div className="space-y-1">
        <div className="rounded bg-destructive/10 p-2 font-mono text-xs">
          <div className="mb-1 text-[10px] uppercase text-destructive">
            − 이전
          </div>
          <pre className="overflow-x-auto scrollbar-thin whitespace-pre-wrap break-words">
            {input.old_string}
          </pre>
        </div>
        <div className="rounded bg-primary/10 p-2 font-mono text-xs">
          <div className="mb-1 text-[10px] uppercase text-primary">+ 이후</div>
          <pre className="overflow-x-auto scrollbar-thin whitespace-pre-wrap break-words">
            {input.new_string}
          </pre>
        </div>
      </div>
    );
  }
  if (name === "Write" && input?.content != null) {
    return <Mono>{String(input.content)}</Mono>;
  }
  if (name === "Bash") {
    return (
      <div className="space-y-1">
        {input?.description && (
          <div className="text-xs text-muted-foreground">
            {input.description}
          </div>
        )}
        <Mono>{input?.command ?? ""}</Mono>
      </div>
    );
  }
  return <Mono>{JSON.stringify(input, null, 2)}</Mono>;
}

export function ToolCall({ name, input, result }: Props) {
  const [open, setOpen] = useState(false);
  const icon = TOOL_ICON[name] ?? "🔧";
  const head = headline(name, input);
  const err = result?.isError;

  return (
    <div
      className={cn(
        "my-1.5 overflow-hidden rounded-md border text-sm",
        err && "border-destructive/40",
      )}
    >
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2 bg-muted/40 px-2.5 py-1.5 text-left hover:bg-muted"
      >
        <span className="w-4 shrink-0 text-center font-mono text-xs text-muted-foreground">
          {icon}
        </span>
        <span className="shrink-0 font-medium">{name}</span>
        {head && (
          <span className="truncate font-mono text-xs text-muted-foreground">
            {head}
          </span>
        )}
        {err && (
          <span className="ml-auto shrink-0 text-xs text-destructive">
            오류
          </span>
        )}
        <span
          className={cn(
            "shrink-0 text-xs text-muted-foreground transition-transform",
            !err && "ml-auto",
            open && "rotate-90",
          )}
        >
          ›
        </span>
      </button>
      {open && (
        <div className="space-y-2 border-t bg-card p-2.5">
          <ToolBody name={name} input={input} />
          {result && (
            <div>
              <div className="mb-1 text-[10px] uppercase text-muted-foreground">
                결과
              </div>
              <pre
                className={cn(
                  "max-h-96 overflow-auto scrollbar-thin whitespace-pre-wrap break-words rounded p-2 font-mono text-xs leading-relaxed",
                  err
                    ? "bg-destructive/10 text-destructive"
                    : "bg-foreground/[0.04]",
                )}
              >
                {result.text || "(빈 결과)"}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
