import "server-only";
import { db, queryAll } from "./db";
import type { Channel, ContentStatus, Format } from "./content-options";

export type Service = { id: number; name: string; color: string };

export type Content = {
  id: number;
  title: string;
  service_id: number | null;
  channel: Channel;
  format: Format;
  owner_id: number | null;
  publish_date: string | null;
  status: ContentStatus;
  url: string;
  memo: string;
};

export type LinkedTask = {
  id: number;
  content_id: number;
  title: string;
  status: "todo" | "doing" | "done";
  assignee_id: number | null;
};

export function listServices(): Service[] {
  return queryAll<Service>(
    "SELECT id, name, color FROM services WHERE is_active = 1 ORDER BY sort_order, id",
  );
}

// 기간 안의 콘텐츠 (필터: 서비스·채널·담당자, 비어 있으면 전체)
export function contentsBetween(
  from: string,
  to: string,
  filter: { serviceId: number | null; channel: string | null; ownerId: number | null },
): Content[] {
  const where = ["deleted_at IS NULL", "publish_date BETWEEN ? AND ?"];
  const params: (string | number)[] = [from, to];
  if (filter.serviceId) {
    where.push("service_id = ?");
    params.push(filter.serviceId);
  }
  if (filter.channel) {
    where.push("channel = ?");
    params.push(filter.channel);
  }
  if (filter.ownerId) {
    where.push("owner_id = ?");
    params.push(filter.ownerId);
  }
  return queryAll<Content>(
    `SELECT id, title, service_id, channel, format, owner_id, publish_date, status, url, memo
       FROM contents WHERE ${where.join(" AND ")}
      ORDER BY publish_date, id`,
    ...params,
  );
}

// 콘텐츠들에 연결된 업무
export function tasksForContents(contentIds: number[]): LinkedTask[] {
  if (contentIds.length === 0) return [];
  const marks = contentIds.map(() => "?").join(",");
  return queryAll<LinkedTask>(
    `SELECT id, content_id, title, status, assignee_id FROM tasks
      WHERE deleted_at IS NULL AND content_id IN (${marks})
      ORDER BY id`,
    ...contentIds,
  );
}

type ContentInput = Omit<Content, "id">;

export function createContent(c: ContentInput, createdBy: number) {
  db.prepare(
    `INSERT INTO contents (title, service_id, channel, format, owner_id, publish_date, status, url, memo, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(c.title, c.service_id, c.channel, c.format, c.owner_id, c.publish_date, c.status, c.url, c.memo, createdBy);
}

export function updateContent(id: number, c: ContentInput) {
  db.prepare(
    `UPDATE contents SET title = ?, service_id = ?, channel = ?, format = ?, owner_id = ?,
        publish_date = ?, status = ?, url = ?, memo = ?, updated_at = datetime('now', 'localtime')
      WHERE id = ? AND deleted_at IS NULL`,
  ).run(c.title, c.service_id, c.channel, c.format, c.owner_id, c.publish_date, c.status, c.url, c.memo, id);
}

// 휴지통으로
export function softDeleteContent(id: number) {
  db.prepare("UPDATE contents SET deleted_at = datetime('now', 'localtime') WHERE id = ?").run(id);
}

// 콘텐츠에 딸린 업무 만들기 (담당자 = 콘텐츠 담당자, 마감 = 발행일)
export function addTaskForContent(contentId: number, title: string, createdBy: number) {
  const content = db
    .prepare("SELECT owner_id, publish_date FROM contents WHERE id = ? AND deleted_at IS NULL")
    .get(contentId) as { owner_id: number | null; publish_date: string | null } | undefined;
  if (!content) return;
  db.prepare(
    `INSERT INTO tasks (title, assignee_id, due_date, priority, status, created_by, content_id)
     VALUES (?, ?, ?, 'normal', 'todo', ?, ?)`,
  ).run(title, content.owner_id ?? createdBy, content.publish_date, createdBy, contentId);
}
