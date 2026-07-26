// Claude Code jsonl transcript 데이터 모델 (서버 전용)

export interface TokenTotals {
  input: number;
  output: number;
  cacheRead: number;
  cacheCreation: number;
}

export function emptyTokens(): TokenTotals {
  return { input: 0, output: 0, cacheRead: 0, cacheCreation: 0 };
}

export type ContentBlock =
  | { kind: "text"; text: string }
  | { kind: "thinking"; text: string }
  | { kind: "tool_use"; id: string; name: string; input: unknown }
  | {
      kind: "tool_result";
      toolUseId: string;
      text: string;
      isError: boolean;
    }
  | { kind: "image"; media?: string }
  | { kind: "unknown"; raw: unknown };

export type Role = "user" | "assistant" | "system";

export interface ChatMessage {
  uuid: string;
  parentUuid: string | null;
  role: Role;
  isSidechain: boolean;
  isMeta: boolean;
  timestamp: string | null;
  model: string | null;
  usage: TokenTotals | null;
  blocks: ContentBlock[];
  /** 하위(사이드체인 등) 메시지의 uuid 목록 — 트리 구성용 */
  children?: string[];
}

export interface SessionMeta {
  sessionId: string;
  /** 절대 파일 경로 */
  file: string;
  /** 인코딩된 프로젝트 폴더명 (예: -home-raspvery-JB-Worldcup) */
  projectDir: string;
  /** 실제 작업 디렉토리 (jsonl cwd 에서 추출) */
  cwd: string;
  gitBranch: string | null;
  version: string | null;
  slug: string | null;
  /** 첫 사용자 프롬프트 — 제목 대용 */
  title: string;
  /** 가장 많이 쓰인 모델 */
  model: string | null;
  startedAt: string | null;
  endedAt: string | null;
  /** user+assistant 실제 대화 메시지 수 (meta 제외) */
  messageCount: number;
  toolUseCount: number;
  tokens: TokenTotals;
  hasSidechain: boolean;
  /** 파일 크기(byte) */
  size: number;
  /** 파일 mtime (ISO) */
  mtime: string;
}

export interface ParsedSession {
  meta: SessionMeta;
  messages: ChatMessage[];
}

export interface ProjectSummary {
  projectDir: string;
  cwd: string;
  displayName: string;
  sessionCount: number;
  messageCount: number;
  toolUseCount: number;
  tokens: TokenTotals;
  firstActivity: string | null;
  lastActivity: string | null;
  /** 이 프로젝트에 memory/ 폴더 존재 여부 */
  hasMemory: boolean;
  /** 이 프로젝트 데이터가 존재하는 소스 (예: ["WSL"], ["Windows"], ["WSL","Windows"]) */
  sources: string[];
  /** project-map 스킬 산출물(docs/project-map.html) 존재 여부 */
  hasProjectMap: boolean;
}
