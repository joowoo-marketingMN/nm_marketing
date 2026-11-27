// 개발·테스트용 가상 데이터 넣기 (data-dev 폴더에만, 각 표가 비어 있을 때만 넣습니다)
// 사용법: npm run seed-dev
//
// 테스트 계정 (개발 모드 http://localhost:3001 에서만 쓰는 계정)
//   아이디 marketer1 / 비밀번호 test-pass-1
//   아이디 marketer2 / 비밀번호 test-pass-2
import { openDb, hashPassword } from "./db-helper.mjs";

const db = openDb();
const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(new Date());
const day = (offset) => {
  const d = new Date(today + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
};
const count = (table) => db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
const userId = (username) => db.prepare("SELECT id FROM users WHERE username = ?").get(username)?.id ?? null;
const serviceId = (name) => db.prepare("SELECT id FROM services WHERE name = ?").get(name)?.id ?? null;

// ── 사용자 + 업무 ─────────────────────────────
if (count("users") > 0) {
  console.log("이미 사용자가 있어 사용자·업무 가상 데이터는 건너뜁니다.");
} else {
  const addUser = db.prepare(
    "INSERT INTO users (username, name, password_hash, color) VALUES (?, ?, ?, ?)",
  );
  const me = addUser.run("marketer1", "마케터1", hashPassword("test-pass-1"), "#3b82f6").lastInsertRowid;
  const mate = addUser.run("marketer2", "마케터2", hashPassword("test-pass-2"), "#a855f7").lastInsertRowid;

  const addTask = db.prepare(
    `INSERT INTO tasks (title, assignee_id, due_date, priority, status, created_by, completed_at)
     VALUES (?, ?, ?, ?, ?, ?, CASE WHEN ? = 'done' THEN datetime('now', 'localtime') END)`,
  );
  const tasks = [
    ["인스타 카드뉴스 문구 검토", me, day(0), "high", "todo"],
    ["SCONchat 소개서 최신본 확인", me, day(0), "normal", "todo"],
    ["주간 회의 자료 정리", me, day(0), "normal", "done"],
    ["홈페이지 배너 문구 초안", me, day(-2), "normal", "doing"],
    ["12월 뉴스레터 기획", me, day(3), "normal", "doing"],
    ["인스타 릴스 아이디어 정리", me, day(10), "low", "todo"],
    ["wiseON 카드뉴스 디자인", mate, day(1), "normal", "todo"],
    ["홈페이지 배너 교체", mate, day(0), "high", "doing"],
    ["전자문서 서비스 소개 이미지 제작", mate, day(5), "normal", "todo"],
    ["11월 인스타 게시물 정리", mate, day(-3), "normal", "done"],
  ];
  for (const [title, who, due, priority, status] of tasks) {
    addTask.run(title, who, due, priority, status, who, status);
  }
  console.log("사용자·업무 가상 데이터를 넣었습니다. (사용자 2명, 업무 10건)");
}

// ── 발행 캘린더 콘텐츠 ─────────────────────────
if (count("contents") > 0) {
  console.log("이미 콘텐츠가 있어 콘텐츠 가상 데이터는 건너뜁니다.");
} else {
  const me = userId("marketer1");
  const mate = userId("marketer2");
  const add = db.prepare(
    `INSERT INTO contents (title, service_id, channel, format, owner_id, publish_date, status, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const rows = [
    ["알림톡 단가 한눈에 보기", "SCONchat", "instagram", "cardnews", me, day(-6), "published"],
    ["wiseON 신규 기능 소개", "wiseON", "homepage", "article", mate, day(-2), "published"],
    ["전자문서 도입 3단계", "전자문서", "instagram", "cardnews", me, day(1), "review"],
    ["브랜드메시지 활용 팁", "브랜드메시지", "instagram", "reels", mate, day(3), "making"],
    ["wiseU Cloud 고객 사례", "wiseU Cloud", "homepage", "article", me, day(6), "planning"],
    ["연말 시즌 메시지 캠페인", "SCONchat", "instagram", "image", mate, day(10), "planning"],
  ];
  for (const [title, service, channel, format, owner, date, status] of rows) {
    add.run(title, serviceId(service), channel, format, owner, date, status, owner);
  }
  console.log("콘텐츠 가상 데이터를 넣었습니다. (6건)");
}

// ── 콘텐츠 소재 ───────────────────────────────
if (count("ideas") > 0) {
  console.log("이미 소재가 있어 소재 가상 데이터는 건너뜁니다.");
} else {
  const add = db.prepare(
    `INSERT INTO ideas (title, body, service_id, format, source, status, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  const rows = [
    ["알림톡 vs 문자, 비용 비교", "같은 1만 건 발송 시 비용 차이를 표로 비교", "SCONchat", "cardnews", "inquiry", "candidate", "marketer1"],
    ["종이계약 vs 전자계약 하루", "계약서 한 장이 처리되는 과정을 비교하는 짧은 영상", "전자문서", "reels", "issue", "candidate", "marketer2"],
    ["wiseON 신규 대시보드 기능", "이번 업데이트로 추가된 기능 3가지 소개", "wiseON", "article", "update", "candidate", "marketer1"],
    ["브랜드메시지 발송 전 체크리스트", "광고성 정보 표기, 수신 동의 등 자주 놓치는 항목", "브랜드메시지", "cardnews", "sales", "adopted", "marketer2"],
    ["연말 인사 메시지 템플릿", "", "SCONchat", "image", "own", "hold", "marketer1"],
  ];
  for (const [title, body, service, format, source, status, user] of rows) {
    add.run(title, body, serviceId(service), format, source, status, userId(user));
  }
  console.log("소재 가상 데이터를 넣었습니다. (5건)");
}

// ── 자료실 (링크는 예시 주소라 실제로 열리지 않습니다) ──
if (count("assets") > 0) {
  console.log("이미 자료가 있어 자료 가상 데이터는 건너뜁니다.");
} else {
  const add = db.prepare(
    `INSERT INTO assets (title, url, type, service_id, year, memo, starred) VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  const rows = [
    ["(예시) SCONchat 서비스 소개서 2026", "intro", "SCONchat", 2026, "최신본", 1],
    ["(예시) wiseON 브랜드 가이드", "strategy", "wiseON", 2026, "", 1],
    ["(예시) 11월 카드뉴스 원본", "media", "전자문서", 2026, "피그마 내보내기 파일", 0],
    ["(예시) 경쟁사 인스타 분석", "competitor", "기타", 2025, "", 0],
    ["(예시) 2026 상반기 마케팅 계획", "plan", "기타", 2026, "", 0],
  ];
  rows.forEach(([title, type, service, year, memo, starred], n) => {
    add.run(title, `https://drive.google.com/drive/folders/example-${n + 1}`, type, serviceId(service), year, memo, starred);
  });
  console.log("자료 가상 데이터를 넣었습니다. (5건)");
}
