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
  ["기타", "#6b7280"],
];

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

  const { n } = db.prepare("SELECT COUNT(*) AS n FROM services").get();
  if (n === 0) {
    const insert = db.prepare("INSERT INTO services (name, color, sort_order) VALUES (?, ?, ?)");
    DEFAULT_SERVICES.forEach(([name, color], i) => insert.run(name, color, i));
  }
}
