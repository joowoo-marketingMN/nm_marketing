-- 데이터 구조(표) 정의. 프로그램이 켜질 때 없으면 자동으로 만들어집니다.

-- 사용자(마케팅 담당자)
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT NOT NULL UNIQUE,          -- 로그인 아이디
  name          TEXT NOT NULL,                 -- 화면에 보이는 이름
  password_hash TEXT NOT NULL,                 -- 비밀번호(암호화된 값)
  color         TEXT NOT NULL DEFAULT '#3b82f6', -- 담당자 구분 색
  created_at    TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 로그인 상태 기억용
CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id),
  expires_at TEXT NOT NULL
);

-- 서비스 (SCONchat, wiseON …) — 설정 메뉴에서 추가·수정 예정
CREATE TABLE IF NOT EXISTS services (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL,
  color      TEXT NOT NULL DEFAULT '#6b7280',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active  INTEGER NOT NULL DEFAULT 1
);

-- 발행 캘린더의 콘텐츠
CREATE TABLE IF NOT EXISTS contents (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  title        TEXT NOT NULL,
  service_id   INTEGER REFERENCES services(id),
  channel      TEXT NOT NULL DEFAULT 'instagram',  -- instagram / homepage
  format       TEXT NOT NULL DEFAULT 'cardnews',   -- cardnews / reels / image / article / etc
  owner_id     INTEGER REFERENCES users(id),       -- 담당자
  publish_date TEXT,                               -- 발행일 (YYYY-MM-DD)
  status       TEXT NOT NULL DEFAULT 'planning'
               CHECK (status IN ('planning', 'making', 'review', 'published')),
  url          TEXT NOT NULL DEFAULT '',           -- 발행 링크
  memo         TEXT NOT NULL DEFAULT '',
  created_by   INTEGER REFERENCES users(id),
  created_at   TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  updated_at   TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  deleted_at   TEXT
);

-- 콘텐츠 소재(아이디어)
CREATE TABLE IF NOT EXISTS ideas (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  title      TEXT NOT NULL,
  body       TEXT NOT NULL DEFAULT '',             -- 핵심 메시지, 구성 아이디어
  service_id INTEGER REFERENCES services(id),
  format     TEXT NOT NULL DEFAULT 'cardnews',     -- 추천 형식
  source     TEXT NOT NULL DEFAULT 'own'
             CHECK (source IN ('inquiry', 'sales', 'update', 'issue', 'own')),
  ref_url    TEXT NOT NULL DEFAULT '',             -- 참고 링크
  status     TEXT NOT NULL DEFAULT 'candidate'
             CHECK (status IN ('candidate', 'adopted', 'hold', 'scheduled')),
  content_id INTEGER REFERENCES contents(id),      -- 캘린더에 등록된 콘텐츠
  meeting_id INTEGER,                              -- 회의록에서 보낸 소재면 그 회의록 번호
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  deleted_at TEXT
);

-- 자료실 (파일은 구글 드라이브에 두고, 여기에는 링크와 분류만 저장)
CREATE TABLE IF NOT EXISTS assets (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  title      TEXT NOT NULL,
  url        TEXT NOT NULL,                        -- 구글 드라이브 링크
  type       TEXT NOT NULL DEFAULT 'etc',          -- 유형
  service_id INTEGER REFERENCES services(id),
  year       INTEGER,
  memo       TEXT NOT NULL DEFAULT '',
  starred    INTEGER NOT NULL DEFAULT 0,           -- ⭐ 자주 쓰는 자료
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  deleted_at TEXT
);

-- 업무
CREATE TABLE IF NOT EXISTS tasks (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  title        TEXT NOT NULL,
  memo         TEXT NOT NULL DEFAULT '',
  assignee_id  INTEGER REFERENCES users(id),   -- 담당자
  due_date     TEXT,                           -- 마감일 (YYYY-MM-DD)
  priority     TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('high', 'normal', 'low')),
  status       TEXT NOT NULL DEFAULT 'todo'   CHECK (status IN ('todo', 'doing', 'done')),
  content_id   INTEGER REFERENCES contents(id), -- 어떤 콘텐츠의 업무인지 (선택)
  created_by   INTEGER REFERENCES users(id),
  created_at   TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  updated_at   TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  completed_at TEXT,                           -- 완료한 시각
  deleted_at   TEXT                            -- 삭제한 시각 (휴지통용, 비어 있으면 살아 있음)
);

-- 업계 소식 (매주 월요일 구글 뉴스 검색으로 모아 옴)
CREATE TABLE IF NOT EXISTS news_items (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  title        TEXT NOT NULL,
  title_key    TEXT NOT NULL DEFAULT '',        -- 같은 사건의 중복 기사를 걸러내는 비교용 문자열
  link         TEXT NOT NULL UNIQUE,
  press        TEXT NOT NULL DEFAULT '',        -- 언론사
  topic        TEXT NOT NULL DEFAULT 'ai',      -- 주제 (messaging / edoc / ai)
  keyword      TEXT NOT NULL DEFAULT '',        -- 어떤 검색어로 걸렸는지
  published_at TEXT NOT NULL,                   -- 기사 발행 시각
  fetched_at   TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  status       TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'hidden')),
  idea_id      INTEGER REFERENCES ideas(id)     -- 소재로 보냈으면 그 소재 번호
);
CREATE INDEX IF NOT EXISTS idx_news_published ON news_items(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_news_title_key ON news_items(title_key);

-- 프로그램이 기억해 둬야 하는 간단한 값 (예: 뉴스를 마지막으로 모은 시각)
CREATE TABLE IF NOT EXISTS app_state (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- 회의록 / 브레인스토밍 메모 (둘이 함께 고칠 수 있습니다)
CREATE TABLE IF NOT EXISTS meetings (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  title        TEXT NOT NULL,
  meeting_date TEXT NOT NULL,                     -- 회의한 날 (YYYY-MM-DD)
  attendees    TEXT NOT NULL DEFAULT '',          -- 참석자 (자유롭게 적는 글)
  body         TEXT NOT NULL DEFAULT '',          -- 회의 내용 (줄 단위로 적습니다)
  service_id   INTEGER REFERENCES services(id),
  created_by   INTEGER REFERENCES users(id),
  updated_by   INTEGER REFERENCES users(id),      -- 마지막으로 고친 사람
  created_at   TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  updated_at   TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  deleted_at   TEXT
);
CREATE INDEX IF NOT EXISTS idx_meetings_date ON meetings(meeting_date DESC);
