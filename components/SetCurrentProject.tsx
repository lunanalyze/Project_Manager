"use client";

import { useEffect } from "react";
import { setCurrentProject } from "@/lib/currentProject";

/**
 * 프로젝트/세션 페이지에서 렌더하면 헤더에 현재 프로젝트명을 세팅한다.
 * 페이지를 벗어나면(언마운트) 자동으로 지워 헤더 라벨이 사라진다.
 */
export function SetCurrentProject({ name }: { name: string }) {
  useEffect(() => {
    setCurrentProject(name);
    return () => setCurrentProject(null);
  }, [name]);
  return null;
}
