"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export function Markdown({ children }: { children: string }) {
  return (
    <div className="md text-sm leading-relaxed">
      <ReactMarkdown
        // singleTilde: false → 물결 하나(~x~)는 취소선으로 안 봄. `~5~10~`
        // 같은 범위 표기가 의도치 않게 취소선 처리되는 것을 막는다(GFM 표준: ~~취소선~~).
        remarkPlugins={[[remarkGfm, { singleTilde: false }]]}
        components={{
          h1: (p) => <h1 className="mb-2 mt-4 text-lg font-semibold" {...p} />,
          h2: (p) => <h2 className="mb-2 mt-4 text-base font-semibold" {...p} />,
          h3: (p) => <h3 className="mb-1 mt-3 text-sm font-semibold" {...p} />,
          p: (p) => <p className="my-2" {...p} />,
          ul: (p) => <ul className="my-2 list-disc pl-5" {...p} />,
          ol: (p) => <ol className="my-2 list-decimal pl-5" {...p} />,
          li: (p) => <li className="my-0.5" {...p} />,
          a: (p) => (
            <a
              className="text-primary underline underline-offset-2"
              target="_blank"
              rel="noreferrer"
              {...p}
            />
          ),
          blockquote: (p) => (
            <blockquote
              className="my-2 border-l-2 pl-3 text-muted-foreground"
              {...p}
            />
          ),
          table: (p) => (
            <div className="my-2 overflow-x-auto scrollbar-thin">
              <table className="w-full border-collapse text-xs" {...p} />
            </div>
          ),
          th: (p) => (
            <th className="border px-2 py-1 text-left font-medium" {...p} />
          ),
          td: (p) => <td className="border px-2 py-1 align-top" {...p} />,
          code(props) {
            const { children, className } = props as {
              children?: React.ReactNode;
              className?: string;
            };
            const isBlock = /language-/.test(className || "");
            if (isBlock) {
              return (
                <code className={className}>{children}</code>
              );
            }
            return (
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]">
                {children}
              </code>
            );
          },
          pre: (p) => (
            <pre
              className="my-2 overflow-x-auto scrollbar-thin rounded-md bg-muted p-3 font-mono text-xs leading-relaxed"
              {...p}
            />
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
