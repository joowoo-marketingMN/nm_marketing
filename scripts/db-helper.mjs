// 관리용 스크립트들이 함께 쓰는 도우미 (프로그램 본체의 src/lib/db.ts, auth.ts와 같은 방식)
//   --dev 를 붙이면 개발용 데이터(data-dev), 없으면 운영 데이터(data)를 엽니다.
import { DatabaseSync } from "node:sqlite";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { setupDatabase } from "../src/lib/setup-db.mjs";

export const isDev = process.argv.includes("--dev");
export const args = process.argv.slice(2).filter((a) => a !== "--dev");
export const dataDir = path.join(process.cwd(), isDev ? "data-dev" : "data");

export function openDb() {
  fs.mkdirSync(dataDir, { recursive: true });
  const db = new DatabaseSync(path.join(dataDir, "workspace.db"));
  setupDatabase(db);
  return db;
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}
