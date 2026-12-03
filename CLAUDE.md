# wiseMate — Marketing Workspace

서비스사업팀 마케팅 담당자 2명(김현정, 정재우)이 쓰는 사내 업무용 웹 프로그램.
이 문서는 새 대화에서 Claude가 작업을 이어받기 위한 안내서입니다. 결정이 바뀌면 이 문서도 함께 고칩니다.

## 사용자와 일하는 방식
- 사용자는 개발 초보. **쉽고 간결한 한국어**로 설명하고, 전문 용어는 풀어서 말한다.
- **한 단계씩** 제안 → 사용자 결정 → 구현. 한 번에 큰 기획을 쏟아내지 않는다.
- 불필요하게 복잡한 기능은 제안하지 않는다. 구현 가능성과 유지보수 편의 우선.
- 무언가 바꾸면 답변 끝에 **"확인 링크"**(바뀐 화면의 localhost 주소)를 준다.
- 디자인 피드백이 모호하면(예: "그림자") **추측하지 말고 어느 부분인지 먼저 확인**한다.

## 메뉴 (MVP)
| 메뉴 | 경로 | 핵심 |
|---|---|---|
| 대시보드 | `/` | 주간 타임라인(**일~토** 가로 배치, 발행·업무, 서비스 색), 오늘 할 일, 이번 주 진행 현황, 최근 마케팅 인사이트, **최근 회의록**, 통합 검색 |
| 발행 캘린더 | `/calendar` | 월간/리스트, 서비스·채널·담당자 필터, 상태 4단계(기획→제작 중→검토→발행 완료), 콘텐츠에서 업무 추가 |
| 업무 관리 | `/tasks` | [오늘] 내 할 일 체크리스트, [전체] 칸반(할 일/진행 중/완료, 우선순위) |
| 콘텐츠 소재 | `/ideas` | 카드, 출처 5종, 상태 4종(후보/채택/보류/캘린더 등록됨), 캘린더로 보내기. **[📰 업계 소식] 탭** = 매주 월요일 10시 자동 수집, 맨 위 통계 줄, 주제별 5건 먼저 보이고 접기, 기사 → 소재로 보내기 |
| 회의록 | `/meetings` | 목록(최근순)·검색, 상세에서 읽기/고치기 전환. 내용은 **줄 단위**로 적고 줄 옆 [💡 소재로]로 콘텐츠 소재에 보냄(`ideas.meeting_id`에 기록, 보낸 줄은 ✓ 표시). **두 사람이 함께 고침** — 화면을 연 뒤 상대가 먼저 저장했으면 덮어쓰지 않고 알려줌(`base_updated_at` 비교, `MeetingConflict`) |
| 일일보고 소재 뽑기 | `/ideas/extract` | AI(Claude API)로 일일보고 → 소재 후보. **원문은 저장 안 함.** API 키 없음 → 아직 미동작 |
| 자료실 | `/assets` | 구글 드라이브 링크만 저장, 유형·서비스·연도, ⭐ 자주 쓰는 자료 |
| 검색 | `/search` | 업무·콘텐츠·소재·회의록·자료 통합 검색 |
| 설정 | `/settings` | **아직 빈 화면** (예정: 서비스 이름·색 관리, 휴지통 복원, 데이터 내보내기) |

## 정해진 원칙
- **고객 개인정보·고객사명은 저장하지 않는다.** 영업 일일보고 원문 보관 메뉴는 만들지 않기로 함.
- 추후 확장으로 미룬 것: 성과 기록·분석, 사내 시스템 연동.
- 채널: 인스타그램, 홈페이지. 서비스: SCONchat, wiseON, wiseU Cloud, 전자문서, 브랜드메시지, 홈페이지, 솔루션, 기타.
  (서비스 목록은 DB `services` 표. 기본값은 `src/lib/setup-db.mjs`의 `DEFAULT_SERVICES`,
  이미 쓰던 데이터 파일에는 같은 파일의 `upgradeOldDatabase`로 한 번만 추가한다.)

## 디자인 규칙
- 밝고 깔끔한 SaaS 스타일, 배경 `#f5f7fb`, 흰 카드 + 둥근 모서리.
- 카드: 아주 얇은 테두리 + **연한 회색 그림자** `shadow-[0_1px_4px_rgba(15,23,42,0.08)]`, hover 시 조금 진하게.
- **카드에 두꺼운 색 줄(border-left/top 3~4px) 금지.** 파란 빛 번짐 그림자 금지. 오늘 칸 파란 배경 띠 금지.
- 서비스 색은 작은 점이나 연한 배경으로만 표시.
- **주의 시작은 일요일.** 대시보드 주간 표와 월간 캘린더 모두 일·월·화·수·목·금·토 순서(`weekStartOf`, `monthGrid`).
- 한글은 `break-keep`으로 단어 단위 줄바꿈. 글자는 너무 작지 않게(카드 제목 14px 이상).
- 이름: **wiseMate**(메인) / **Marketing Workspace**(서브). 로고 `public/brand/logo.png`.
- 캐릭터(`public/characters/*.webp`, `src/components/Character.tsx`)는 자리마다 하나씩만:
  hello=로그인, laptop=대시보드 인사말, trophy=오늘 할 일 모두 완료, calendar=빈 화면.

## 기술 구조
- Next.js 16 (App Router, `cacheComponents` 끔) + Tailwind 4 + TypeScript.
- DB: Node 내장 `node:sqlite`, 파일 하나. `src/lib/db.ts` (지연 열기, WAL, busy_timeout).
  표 정의 `src/lib/schema.sql`, 준비·기본 서비스 `src/lib/setup-db.mjs`.
- 로그인: 아이디/비밀번호(scrypt 해시) + 쿠키 세션. `src/lib/auth.ts`.
- 데이터 접근 함수는 `src/lib/*.ts`, 서버 동작은 각 화면의 `actions.ts`.
- **업계 소식:** 구글 뉴스 검색 RSS(`news.google.com/rss/search`)를 주제별 검색어로 긁어 옵니다. API 키·돈 안 듦.
  검색어는 `src/lib/news-options.ts`(화면·서버 공용), 수집·중복 제거는 `src/lib/news.ts`.
  검색어 하나당 5건까지만 담고, 제목 낱말이 40% 넘게 겹치면 같은 사건으로 보고 하나만 남깁니다.
  예약 프로그램 없이, 화면을 열 때 "이번 주 월요일 10시 이후로 수집했는지"를 확인해 안 했으면 그때 모읍니다
  (`ensureWeeklyNews`, 기록은 `app_state` 표). 일반 IT 뉴스 RSS는 우리 서비스 기사가 거의 없어 쓰지 않습니다.
- **서버 동작의 오류 메시지:** 실제 빌드에서는 서버에서 던진 오류 내용이 화면에 가려진다.
  사용자에게 이유를 보여줘야 하면 오류를 던지지 말고 `{ ok: false, message }` 를 돌려줄 것
  (예: `src/app/(main)/meetings/actions.ts`).
- **주의:** Windows PowerShell 5.1로 파일을 편집하지 말 것(한글이 깨짐). 편집은 Edit/Write 또는 node로.

## 운영 (이 PC = 운영 PC, IP 192.168.231.28)
| | 운영 | 개발 |
|---|---|---|
| 실행 | 바탕화면 "wiseMate 켜기" (= `wiseMate 켜기 (앱으로).vbs`) | `npm run dev` |
| 주소 | http://localhost:3000 (동료: http://192.168.231.28:3000) | http://localhost:3001 |
| 데이터 | `data/` (**실제 데이터, 테스트 금지**) | `data-dev/` (가상 데이터, `npm run seed-dev`) |

- 계정 추가·비밀번호 변경: `add-user.bat` (바탕화면 "wiseMate 계정 만들기"). 한글 이름 가능.
- 백업: 켤 때마다 `npm run backup` → **`G:\내 드라이브\wiseMate-백업`** (구글 드라이브, 30개 보관).
  위치는 `.env.local`의 `WISEMATE_BACKUP_DIR`. 이 파일은 Git에 안 올라가므로 PC를 옮기면 다시 적어야 한다.
  구글 드라이브 앱이 꺼져 `G:`가 없으면 백업을 거르지 않고 `문서\wiseMate-backups`에 남기고 경고를 찍는다
  (2026-11-30에 실제로 겪음: 재부팅 후 드라이브 앱이 안 떠서 백업이 조용히 실패하고 있었음).
- 복원: 서버 끄기 → 백업 파일을 `data\workspace.db`로 덮어쓰기 → 켜기.
- **빌드가 깨질 때:** `Failed to open database / Loading persistence directory failed` 는
  Turbopack 캐시(`.next`)가 망가진 것. `.next`를 통째로 지우고 다시 빌드하면 된다.
  `update-wisemate.bat`이 이제 실패 시 한 번 자동으로 그렇게 재시도한다.
  **주의:** 빌드가 실패하면 기존 빌드 결과물도 함께 날아가 프로그램을 켤 수 없게 된다(2026-11-30 겪음).
- **코드 수정 후 반영 순서:** 개발 서버(3001)에서 확인 → 사용자가 **[wiseMate 끄기]** → `update-wisemate.bat` → **[wiseMate 켜기]**.
- **켜는 방식(2026-12-01부터):** `wiseMate 켜기 (앱으로).vbs` 가 ①`start-wisemate.bat quiet` 를 **창 없이** 띄우고
  ②`scripts/open-wisemate.bat` 이 3000 포트가 열릴 때까지 기다렸다가 크롬 `--app=` 모드로 **주소창 없는 창**을 연다.
  까만 창이 안 보이므로 끄려면 **`wiseMate 끄기.bat`**(3000에서 듣고 있는 node.exe만 종료)을 쓴다.
  `quiet` 인자가 없으면 `start-wisemate.bat` 끝에서 `pause` 하므로, 숨겨서 돌릴 때는 반드시 `quiet` 를 넘길 것.
  창 아이콘은 `src/app/icon.png`(파비콘)과 `public/brand/logo.ico`(바로가기용).
- 바탕화면 **wiseMate 폴더**에 바로가기 모음: 켜기 / 업데이트 / 계정 만들기 / 열기 / 수정 요청 메모.
  바로가기와 자동 시작 등록은 `scripts/make-shortcuts.ps1`이 만든다(설치 때 자동 실행, 다시 돌려도 안전).
- **다른 PC에 쓰게 하는 방법 2가지**
  1. **바로 실행 꾸러미(추천)** — `wiseMate 바로실행 꾸러미 만들기.bat` (= build + `npm run portable`).
     `next.config.ts`의 `output: "standalone"` 결과에 이 PC의 node.exe를 얹어 묶는다(약 46MB).
     받는 PC는 Node.js 설치도 인터넷도 필요 없고, 압축을 풀어 `wiseMate 켜기`만 누르면 된다.
     만드는 코드는 `scripts/make-portable.mjs`. 소스 코드는 들어가지 않는다.
  2. **소스 코드 꾸러미:** `npm run package`(바탕화면 아닌 폴더의 `wiseMate 꾸러미 만들기.bat`)로
  `문서\wiseMate-배포\wiseMate-설치-날짜.zip`(약 0.5MB)을 만든다. 업무 데이터·node_modules·.next는 빼고 코드만 담는다.
  받는 PC는 압축을 풀고 `wiseMate 설치.bat` 실행 → Node.js 확인 → npm install → build → 바로가기 생성.
  받는 쪽 안내는 `설치 안내.txt`(설치 끝나면 메모장으로 자동으로 열림).
  **주의:** .bat 안의 한글은 cmd 창에서 깨진다. bat 메시지는 영어로 쓰고 한글 설명은 .txt로 뺄 것.
- **자동 시작:** 윈도우 시작 프로그램 폴더에 `wiseMate 자동 시작.lnk`(최소화 실행).
  `start-wisemate.bat` 맨 앞에 3000 포트 확인이 있어 이미 켜져 있으면 그냥 끝난다(중복 실행 방지).

## 남은 할 일
- [x] 로그인 시 wiseMate 자동 실행 (시작 프로그램, 최소화 창. 2026-11-27)
- [x] 코드 Git 저장 (2026-11-27 첫 저장, 기능 하나 끝날 때마다 커밋)
- [x] 깃허브 원격 저장소 연결 (2026-12-03). **비공개** `joowoo-marketingMN/nm_marketing`, 브랜치 `main`.
  업무 데이터(`data/`, `data-dev/`, 백업, `.env.local`)는 `.gitignore`로 제외 — 코드만 올라간다.
  **주의:** 이 PC의 윈도우 자격 증명에 다른 사람 깃허브 계정이 저장돼 있어 처음엔 403이 났다.
  `"protocol=https`nhost=github.com`n" | git credential reject` 로 지운 뒤 다시 로그인해서 해결.
  (`.git` 폴더에 윈도우가 만든 `desktop.ini` 150여 개가 쌓여 경고가 떴던 것도 이때 지웠다.)
- [x] 백업을 구글 드라이브 폴더로 (2026-11-27. 공유받은 "서비스" 폴더가 아니라 본인 내 드라이브에 저장)
- [ ] 설정 메뉴 (서비스 이름·색, 휴지통 복원, 내보내기)
- [ ] 일일보고 소재 뽑기: API 키 받기 또는 직접 뽑는 방식 추가
- [ ] 고정 IP (사용자가 IT팀에 요청. `docs/전산팀 검토 자료.md` 전달함 2026-11-27)
  - 전산팀 회신에 따라 확인 필요: 백업을 개인 구글 드라이브에 둬도 되는지, HTTPS 필요한지
- [ ] 사용자 수정 요청은 `docs/수정요청.md` 참고
