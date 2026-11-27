import "server-only";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { setupDatabase } from "./setup-db.mjs";

// 모든 데이터는 workspace.db 파일 하나에 저장됩니다.
//   운영 모드(npm run start) → data/      : 실제로 쓰는 데이터
//   개발 모드(npm run dev)   → data-dev/  : 고치면서 테스트하는 가상 데이터
// 이렇게 나눠 두면 프로그램을 고치는 동안 실제 데이터가 섞이지 않아요.
const DATA_DIR = path.join(process.cwd(), process.env.NODE_ENV === "production" ? "data" : "data-dev");
const DB_PATH = path.join(DATA_DIR, "workspace.db");

function openDatabase() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  // 여러 사람이 동시에 저장해도 잠기지 않도록: 잠깐 기다리기 + 동시 읽기·쓰기 모드
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec("PRAGMA journal_mode = WAL;");
  setupDatabase(db);
  return db;
}

// 데이터 파일은 실제로 처음 쓸 때 한 번만 엽니다.
// (프로그램을 고칠 때마다, 또는 빌드할 때 여러 번 열리는 것을 막기 위해)
const globalForDb = globalThis as unknown as { db?: DatabaseSync };
function getDb(): DatabaseSync {
  globalForDb.db ??= openDatabase();
  return globalForDb.db;
}

// 다른 파일에서는 지금처럼 db.prepare(...)로 쓰면 돼요. 실제 열기는 getDb()가 처리해요.
export const db = new Proxy({} as DatabaseSync, {
  get(_target, property) {
    const real = getDb();
    const value = Reflect.get(real, property, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
});

type Param = string | number | null;

// 여러 줄 읽기. (SQLite 결과를 화면에 넘길 수 있는 일반 객체로 바꿔서 돌려줍니다)
export function queryAll<T>(sql: string, ...params: Param[]): T[] {
  return db.prepare(sql).all(...params).map((row) => ({ ...row }) as T);
}

// 한 줄 읽기. 없으면 undefined
export function queryOne<T>(sql: string, ...params: Param[]): T | undefined {
  const row = db.prepare(sql).get(...params);
  return row ? ({ ...row } as T) : undefined;
}
