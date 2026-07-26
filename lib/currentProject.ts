// 현재 조회 중인 프로젝트명을 헤더에 표시하기 위한 초경량 외부 스토어.
// 레이아웃 헤더(HeaderProject)와 각 페이지(SetCurrentProject)는 서로 다른
// 클라이언트 트리에 있지만 이 모듈 싱글턴을 공유해 값을 주고받는다.
// (node 의존 없음 — 클라이언트 컴포넌트에서만 import)

let current: string | null = null;
const listeners = new Set<() => void>();

export function setCurrentProject(name: string | null): void {
  if (current === name) return;
  current = name;
  listeners.forEach((l) => l());
}

export function subscribeCurrentProject(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function getCurrentProject(): string | null {
  return current;
}

/** SSR 스냅샷 — 항상 null (하이드레이션 시 클라이언트도 null 이라 불일치 없음) */
export function getServerCurrentProject(): string | null {
  return null;
}
