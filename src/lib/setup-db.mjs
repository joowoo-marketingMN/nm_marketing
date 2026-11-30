// DB를 열 때마다 실행되는 준비 작업 (프로그램 본체와 scripts 폴더가 함께 사용)
// 1) 표가 없으면 만들기  2) 나중에 추가된 칸 채워 넣기  3) 기본 서비스 목록 넣기
import fs from "node:fs";
import path from "node:path";

const DEFAULT_SERVICES = [
  ["SCONchat", "#3b82f6"],
  ["wiseON", "#a855f7"],
  ["wiseU Cloud", "#06b6d4"],
  ["전자문서", "#22c55e"],
  ["브랜드메시지", "#f59e0b"],
  ["홈페이지", "#ec4899"],
  ["솔루션", "#ef4444"],
  ["기타", "#6b7280"],
];

// 이미 쓰고 있는 데이터 파일에 "한 번만" 해줄 일.
// 기본 서비스를 나중에 더 넣고 싶으면: 위 목록에 추가 → 아래 숫자를 1 올리고
// 그 번호의 if 블록에 넣는 코드를 적으면 됩니다. (이미 한 파일에는 다시 실행되지 않아요)
const SETUP_VERSION = 1;

function addColumnIfMissing(db, table, column, definition) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

export function setupDatabase(db) {
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(fs.readFileSync(path.join(process.cwd(), "src", "lib", "schema.sql"), "utf8"));

  // 예전 데이터 파일에 없던 칸이 있으면 추가
  addColumnIfMissing(db, "tasks", "content_id", "INTEGER REFERENCES contents(id)");
  // 회의록에서 보낸 소재인지 표시 (회의록 기능 추가 전에 만든 데이터 파일용)
  addColumnIfMissing(db, "ideas", "meeting_id", "INTEGER REFERENCES meetings(id)");

  const { n } = db.prepare("SELECT COUNT(*) AS n FROM services").get();
  if (n === 0) {
    const insert = db.prepare("INSERT INTO services (name, color, sort_order) VALUES (?, ?, ?)");
    DEFAULT_SERVICES.forEach(([name, color], i) => insert.run(name, color, i));
  }

  upgradeOldDatabase(db);
}

// 예전에 만들어진 데이터 파일을 지금 기준에 맞추기 (이미 한 일은 건너뜀)
function upgradeOldDatabase(db) {
  const { user_version: done } = db.prepare("PRAGMA user_version").get();
  if (done >= SETUP_VERSION) return;

  if (done < 1) {
    // 1) 서비스에 홈페이지·솔루션 추가하고 '기타'는 맨 뒤로 (2026-11-27)
    const addService = db.prepare(
      "INSERT INTO services (name, color, sort_order) SELECT ?, ?, ?" +
        " WHERE NOT EXISTS (SELECT 1 FROM services WHERE name = ?)",
    );
    addService.run("홈페이지", "#ec4899", 5, "홈페이지");
    addService.run("솔루션", "#ef4444", 6, "솔루션");
    db.prepare("UPDATE services SET sort_order = 7 WHERE name = '기타'").run();
  }

  db.exec(`PRAGMA user_version = ${SETUP_VERSION}`);
}
