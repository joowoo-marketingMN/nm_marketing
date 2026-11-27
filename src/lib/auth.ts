import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db, queryAll, queryOne } from "./db";

export type User = { id: number; username: string; name: string; color: string };

const COOKIE_NAME = "mw_session";
const SESSION_DAYS = 30;

// 비밀번호는 그대로 저장하지 않고, 되돌릴 수 없는 값으로 바꿔 저장합니다.
export function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const test = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(hash, "hex");
  return original.length === test.length && crypto.timingSafeEqual(original, test);
}

// 아이디·비밀번호가 맞으면 로그인 상태를 만들고 true를 돌려줍니다.
export async function login(username: string, password: string) {
  const row = queryOne<{ id: number; password_hash: string }>(
    "SELECT id, password_hash FROM users WHERE username = ?",
    username,
  );
  if (!row || !verifyPassword(password, row.password_hash)) return false;

  const token = crypto.randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  db.prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)").run(
    token,
    row.id,
    expires.toISOString(),
  );

  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires,
  });
  return true;
}

export async function logout() {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (token) db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
  store.delete(COOKIE_NAME);
}

// 지금 로그인한 사람. 로그인 안 했으면 null
export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  const user = queryOne<User>(
    `SELECT u.id, u.username, u.name, u.color
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token = ? AND s.expires_at > ?`,
    token,
    new Date().toISOString(),
  );
  return user ?? null;
}

// 로그인이 꼭 필요한 화면·기능에서 사용. 로그인 안 했으면 로그인 화면으로 보냅니다.
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export function listUsers(): User[] {
  return queryAll<User>("SELECT id, username, name, color FROM users ORDER BY id");
}
