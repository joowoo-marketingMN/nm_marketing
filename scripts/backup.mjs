// 운영 데이터 백업: data/workspace.db 를 날짜가 붙은 파일로 복사해 둡니다.
// 사용법: npm run backup
//
// 저장 위치: 기본은 "문서\wiseMate-backups" 폴더.
//   구글 드라이브 폴더 등으로 바꾸려면 프로그램 폴더의 .env.local 에
//   WISEMATE_BACKUP_DIR=G:\내 드라이브\wiseMate-backups   처럼 한 줄 넣으세요.
// 최근 30개만 남기고 오래된 백업은 자동으로 지웁니다.
//
// 복원 방법: 프로그램을 끈 뒤, 원하는 백업 파일을 data\workspace.db 이름으로 바꿔서 덮어쓰고 다시 켜면 돼요.
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const KEEP = 30;

// 기본 백업 위치 (이 PC 안)
const FALLBACK_DIR = path.join(os.homedir(), "Documents", "wiseMate-backups");

// .env.local 에서 WISEMATE_BACKUP_DIR 읽기 (없으면 기본 위치)
function backupDir() {
  if (process.env.WISEMATE_BACKUP_DIR) return process.env.WISEMATE_BACKUP_DIR;
  const envFile = path.join(process.cwd(), ".env.local");
  if (fs.existsSync(envFile)) {
    const line = fs.readFileSync(envFile, "utf8").split(/\r?\n/).find((l) => l.startsWith("WISEMATE_BACKUP_DIR="));
    if (line) return line.slice("WISEMATE_BACKUP_DIR=".length).trim();
  }
  return FALLBACK_DIR;
}

// 정해둔 폴더를 쓸 수 없으면(예: 구글 드라이브 앱이 꺼져 G: 가 없을 때)
// 백업을 거르지 말고 이 PC 안에라도 남깁니다.
function usableDir() {
  const wanted = backupDir();
  try {
    fs.mkdirSync(wanted, { recursive: true });
    return { dir: wanted, fellBack: false };
  } catch (e) {
    console.log(`\n[주의] 백업 폴더를 쓸 수 없습니다: ${wanted}`);
    console.log(`       (${e.code === "ENOENT" ? "폴더가 없어요. 구글 드라이브 앱이 꺼져 있지 않은지 확인하세요." : e.message})`);
    if (path.resolve(wanted) === path.resolve(FALLBACK_DIR)) throw e;
    fs.mkdirSync(FALLBACK_DIR, { recursive: true });
    console.log(`       대신 이 PC 안에 백업합니다: ${FALLBACK_DIR}\n`);
    return { dir: FALLBACK_DIR, fellBack: true };
  }
}

const source = path.join(process.cwd(), "data", "workspace.db");
if (!fs.existsSync(source)) {
  console.log("아직 운영 데이터가 없어 백업을 건너뜁니다.");
  process.exit(0);
}

const { dir, fellBack } = usableDir();

const stamp = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
})
  .format(new Date())
  .replace(/[- :]/g, "")
  .replace(/^(\d{8})(\d{4})$/, "$1-$2");
const target = path.join(dir, `wisemate-${stamp}.db`);

// 프로그램이 켜져 있어도 안전하게 복사되는 SQLite 기본 기능(VACUUM INTO) 사용
if (fs.existsSync(target)) fs.rmSync(target);
const db = new DatabaseSync(source);
db.exec(`VACUUM INTO '${target.replace(/'/g, "''")}'`);
db.close();

// 오래된 백업 정리
const old = fs
  .readdirSync(dir)
  .filter((f) => /^wisemate-\d{8}-\d{4}\.db$/.test(f))
  .sort()
  .slice(0, -KEEP);
for (const f of old) fs.rmSync(path.join(dir, f));

console.log(`백업 완료: ${target}${old.length ? ` (오래된 백업 ${old.length}개 정리)` : ""}`);
if (fellBack) {
  console.log("[주의] 원래 정해둔 폴더(구글 드라이브 등)에는 백업되지 않았습니다.");
}
