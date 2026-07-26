"use client";

import { useSyncExternalStore } from "react";
import {
  subscribeCurrentProject,
  getCurrentProject,
  getServerCurrentProject,
} from "@/lib/currentProject";

/** 상단 바 우측에 현재 조회 중인 프로젝트명을 작게 표시 (없으면 숨김) */
export function HeaderProject() {
  const name = useSyncExternalStore(
    subscribeCurrentProject,
    getCurrentProject,
    getServerCurrentProject,
  );
  if (!name) return null;
  return (
    <div
      title={name}
      className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground"
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
      <span className="hidden max-w-[38vw] truncate sm:inline">{name}</span>
    </div>
  );
}
