import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { ThemeToggle } from "@/components/ThemeToggle";
import { HeaderProject } from "@/components/HeaderProject";

export const metadata: Metadata = {
  title: "Project Manager — Claude 세션 뷰어",
  description: "Claude Code 대화 기록(jsonl)을 프로젝트별로 관리하고 렌더링",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme:dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-screen">
        <header className="sticky top-0 z-30 border-b bg-card/80 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4">
            <Link href="/" className="font-semibold tracking-tight">
              📁 Project Manager
            </Link>
            <nav className="flex items-center gap-4 text-sm text-muted-foreground">
              <Link href="/" className="hover:text-foreground">대시보드</Link>
              <Link href="/timeline" className="hover:text-foreground">타임라인</Link>
              <Link href="/search" className="hover:text-foreground">검색</Link>
            </nav>
            <div className="ml-auto flex min-w-0 items-center gap-3">
              <HeaderProject />
              <ThemeToggle />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
