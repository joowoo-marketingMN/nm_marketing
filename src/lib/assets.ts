import "server-only";
import { db, queryAll } from "./db";
import type { AssetType } from "./content-options";

export type Asset = {
  id: number;
  title: string;
  url: string;
  type: AssetType;
  service_id: number | null;
  year: number | null;
  memo: string;
  starred: number; // 1이면 ⭐
};

const COLUMNS = "id, title, url, type, service_id, year, memo, starred";

// 자료 목록 (필터: 서비스·유형·연도·검색어)
export function listAssets(filter: {
  serviceId: number | null;
  type: string | null;
  year: number | null;
  q: string;
}): Asset[] {
  const where = ["deleted_at IS NULL"];
  const params: (string | number)[] = [];
  if (filter.serviceId) {
    where.push("service_id = ?");
    params.push(filter.serviceId);
  }
  if (filter.type) {
    where.push("type = ?");
    params.push(filter.type);
  }
  if (filter.year) {
    where.push("year = ?");
    params.push(filter.year);
  }
  if (filter.q) {
    where.push("(title LIKE ? OR memo LIKE ?)");
    params.push(`%${filter.q}%`, `%${filter.q}%`);
  }
  return queryAll<Asset>(
    `SELECT ${COLUMNS} FROM assets WHERE ${where.join(" AND ")}
      ORDER BY year DESC, updated_at DESC, id DESC`,
    ...params,
  );
}

// ⭐ 자주 쓰는 자료 (필터와 상관없이 항상 위에)
export function starredAssets(): Asset[] {
  return queryAll<Asset>(
    `SELECT ${COLUMNS} FROM assets WHERE deleted_at IS NULL AND starred = 1 ORDER BY title`,
  );
}

// 연도 필터에 보여줄 연도 목록
export function assetYears(): number[] {
  return queryAll<{ year: number }>(
    "SELECT DISTINCT year FROM assets WHERE deleted_at IS NULL AND year IS NOT NULL ORDER BY year DESC",
  ).map((r) => r.year);
}

type AssetInput = Omit<Asset, "id">;

export function createAsset(a: AssetInput, createdBy: number) {
  db.prepare(
    `INSERT INTO assets (title, url, type, service_id, year, memo, starred, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(a.title, a.url, a.type, a.service_id, a.year, a.memo, a.starred, createdBy);
}

export function updateAsset(id: number, a: AssetInput) {
  db.prepare(
    `UPDATE assets SET title = ?, url = ?, type = ?, service_id = ?, year = ?, memo = ?, starred = ?,
        updated_at = datetime('now', 'localtime')
      WHERE id = ? AND deleted_at IS NULL`,
  ).run(a.title, a.url, a.type, a.service_id, a.year, a.memo, a.starred, id);
}

export function setStarred(id: number, starred: boolean) {
  db.prepare("UPDATE assets SET starred = ? WHERE id = ? AND deleted_at IS NULL").run(starred ? 1 : 0, id);
}

export function softDeleteAsset(id: number) {
  db.prepare("UPDATE assets SET deleted_at = datetime('now', 'localtime') WHERE id = ?").run(id);
}
