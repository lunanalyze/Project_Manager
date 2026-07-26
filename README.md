# Project Manager

Claude Code 대화 기록(`~/.claude/projects/**/*.jsonl`)을 프로젝트별로 관리하고
사람이 읽기 좋은 형태로 렌더링하는 로컬 WebUI.

## 실행

```bash
npm install
npm run dev        # http://localhost:3060
```

다른 포트: `PORT=3111 npm run dev`

### 데이터 소스 (여러 곳 병합)

Claude 세션 로그를 여러 위치에서 함께 읽을 수 있습니다(예: WSL 홈 + Windows).
`.env.local`(이 기기 전용, gitignore)에 지정하거나 env 로 넘깁니다.

```bash
# 여러 소스 병합 (콤마 구분) — 권장
CLAUDE_PROJECTS_DIRS=/home/raspvery/.claude/projects,/mnt/c/Users/JBB/.claude/projects npm run dev

# 단일 소스만
CLAUDE_PROJECTS_DIR=/path/to/projects npm run dev
```

- 우선순위: `CLAUDE_PROJECTS_DIRS` > `CLAUDE_PROJECTS_DIR` > 기본(`~/.claude/projects`).
- 같은 프로젝트 폴더가 여러 소스에 있으면 **세션을 합치고**, 같은 세션ID가 겹치면
  **최신(mtime) 파일**을 채택합니다. → Windows에서 돌린 세션도 새로고침으로 실시간 반영.

## 기능

- **대시보드** (`/`) — 전체 통계(프로젝트·세션·메시지·도구 호출), 토큰 사용량 분해,
  프로젝트 카드 목록
- **프로젝트 상세** (`/projects/[project]`) — 프로젝트별 세션 목록 + 집계
- **세션 상세** (`/projects/[project]/[session]`) — 대화 타임라인
  - 마크다운 렌더링, 사고 과정(thinking) 접기/펼치기
  - 도구 호출을 도구별로 렌더(Bash 터미널, Edit diff, Read/Write 등) + 결과 짝지어 표시
  - 서브에이전트(사이드체인) 메시지 들여쓰기 구분
  - 토큰 분해 + 추정 비용, 소요 시간
- **타임라인** (`/timeline`) — 모든 프로젝트 세션을 날짜별 시간순으로
- **검색** (`/search`) — 전 세션 본문/도구/사고 과정 통합 검색, 결과에서 해당 메시지로 이동
- **북마크·태그·메모** — 각 세션에 ⭐북마크, 태그, 자유 메모를 달 수 있음(사이드카
  저장소 `data/sidecar.json`). 북마크한 세션은 대시보드 상단에, 태그/요약은 세션 목록에 노출
- **AI 요약** — 세션 상세에서 “요약 생성”을 누르면 Claude가 대화를 요약해 캐시(한 줄 요약/
  주요 작업/결과). 세션이 바뀌면 “세션 변경됨” 배지 표시 → 다시 생성 가능

### AI 요약 설정

요약은 Claude API를 호출합니다. 자격증명은 다음 순서로 자동 해석됩니다:
`ANTHROPIC_API_KEY` → `ANTHROPIC_AUTH_TOKEN` → `ant auth login` 프로필.
아무것도 없으면 요약 버튼이 친절한 안내 메시지를 표시합니다.

- 모델 변경: `PM_SUMMARY_MODEL=claude-haiku-4-5 npm run dev` (기본 `claude-opus-4-8`)
- 사이드카 저장 위치 변경: `PM_DATA_DIR=/path npm run dev`

## 구조

```
app/                     # Next.js App Router 페이지
  page.tsx               # 대시보드
  projects/[project]/    # 프로젝트·세션 페이지
  timeline/              # 타임라인
  search/                # 검색 UI
  api/search/            # 검색 API
lib/
  types.ts               # 데이터 모델
  parser.ts              # jsonl → 타입드 메시지/메타 (mtime 캐시)
  projects.ts            # 프로젝트/세션 목록·집계
  search.ts              # 통합 검색
  store.ts               # 사이드카 저장소 (태그/북마크/메모/요약 캐시)
  summarize.ts           # 세션 요약 (Claude API)
  pricing.ts             # ⚠️ 추정 단가 (요금제에 맞게 수정)
  paths.ts / format.ts   # 경로·표시 유틸
api/sidecar/, api/summarize/  # 부가데이터·요약 API
components/              # UI 컴포넌트 (대화 뷰, 카드, 통계, 사이드카 등)
```

## 참고

- **비용은 추정치**입니다. `lib/pricing.ts`의 단가(USD/100만 토큰)를 본인 요금제에
  맞게 수정하세요. 토큰 수치 자체는 jsonl `usage`에서 그대로 집계한 실제값입니다.
- jsonl은 **읽기 전용**으로만 다룹니다. 새로고침하면 최신 세션이 반영됩니다.
- 로컬 전용 도구이므로 localhost 바인딩을 전제로 합니다.

## 다음 후보 (미구현)

- 세션 요약 자동 생성(캐시), 수동 태그/북마크/메모(사이드카 저장소),
  변경 파일 목록 추출, 프로젝트별 메모리(`memory/`) 뷰, 정적 내보내기(공유용)
```
