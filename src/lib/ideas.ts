import "server-only";
import { db, queryAll } from "./db";
import type { Channel, Format, IdeaSource, IdeaStatus } from "./content-options";

export type Idea = {
  id: number;
  title: string;
  body: string;
  service_id: number | null;
  format: Format;
  source: IdeaSource;
  ref_url: string;
  status: IdeaStatus;
  content_id: number | null;
  publish_date: string | null; // 캘린더에 등록된 경우 발행일
  created_by: number | null;
  created_at: string;
};

// 소재 목록 (필터: 상태·서비스·출처·검색어)
export function listIdeas(filter: {
  status: IdeaStatus;
  serviceId: number | null;
  source: string | null;
  q: string;
}): Idea[] {
  const where = ["i.deleted_at IS NULL", "i.status = ?"];
  const params: (string | number)[] = [filter.status];
  if (filter.serviceId) {
    where.push("i.service_id = ?");
    params.push(filter.serviceId);
  }
  if (filter.source) {
    where.push("i.source = ?");
    params.push(filter.source);
  }
  if (filter.q) {
    where.push("(i.title LIKE ? OR i.body LIKE ?)");
    params.push(`%${filter.q}%`, `%${filter.q}%`);
  }
  return queryAll<Idea>(
    `SELECT i.id, i.title, i.body, i.service_id, i.format, i.source, i.ref_url, i.status,
            i.content_id, c.publish_date, i.created_by, i.created_at
       FROM ideas i LEFT JOIN contents c ON c.id = i.content_id AND c.deleted_at IS NULL
      WHERE ${where.join(" AND ")}
      ORDER BY i.updated_at DESC, i.id DESC`,
    ...params,
  );
}

// 탭에 표시할 상태별 개수
export function countIdeasByStatus(): Record<string, number> {
  const rows = queryAll<{ status: string; n: number }>(
    "SELECT status, COUNT(*) AS n FROM ideas WHERE deleted_at IS NULL GROUP BY status",
  );
  return Object.fromEntries(rows.map((r) => [r.status, r.n]));
}

type IdeaInput = {
  title: string;
  body: string;
  service_id: number | null;
  format: Format;
  source: IdeaSource;
  ref_url: string;
  status: IdeaStatus;
};

// 새 소재를 만들고, 만들어진 소재 번호를 돌려줍니다.
// (회의록에서 보낸 소재면 meetingId 에 회의록 번호가 들어옵니다)
export function createIdea(i: IdeaInput, createdBy: number, meetingId: number | null = null): number {
  const result = db
    .prepare(
      `INSERT INTO ideas (title, body, service_id, format, source, ref_url, status, created_by, meeting_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(i.title, i.body, i.service_id, i.format, i.source, i.ref_url, i.status, createdBy, meetingId);
  return Number(result.lastInsertRowid);
}

export function updateIdea(id: number, i: IdeaInput) {
  db.prepare(
    `UPDATE ideas SET title = ?, body = ?, service_id = ?, format = ?, source = ?, ref_url = ?,
        status = ?, updated_at = datetime('now', 'localtime')
      WHERE id = ? AND deleted_at IS NULL`,
  ).run(i.title, i.body, i.service_id, i.format, i.source, i.ref_url, i.status, id);
}

export function softDeleteIdea(id: number) {
  db.prepare("UPDATE ideas SET deleted_at = datetime('now', 'localtime') WHERE id = ?").run(id);
}

// [캘린더에 등록]: 소재 내용으로 콘텐츠를 만들고, 소재 상태를 '캘린더 등록됨'으로 바꿉니다.
export function scheduleIdea(
  id: number,
  plan: { publishDate: string; channel: Channel; ownerId: number | null },
  userId: number,
) {
  const idea = db
    .prepare("SELECT title, body, service_id, format FROM ideas WHERE id = ? AND deleted_at IS NULL")
    .get(id) as { title: string; body: string; service_id: number | null; format: Format } | undefined;
  if (!idea) return;

  const result = db
    .prepare(
      `INSERT INTO contents (title, service_id, channel, format, owner_id, publish_date, status, memo, created_by)
       VALUES (?, ?, ?, ?, ?, ?, 'planning', ?, ?)`,
    )
    .run(idea.title, idea.service_id, plan.channel, idea.format, plan.ownerId, plan.publishDate, idea.body, userId);

  db.prepare(
    `UPDATE ideas SET status = 'scheduled', content_id = ?, updated_at = datetime('now', 'localtime')
      WHERE id = ?`,
  ).run(Number(result.lastInsertRowid), id);
}
