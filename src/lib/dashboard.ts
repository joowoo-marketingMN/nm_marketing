import "server-only";
import { queryAll, queryOne } from "./db";

// 아직 발행 전인 콘텐츠의 상태별 개수 + 이번 달 발행 완료 개수
export function contentProgress(month: string) {
  const rows = queryAll<{ status: string; n: number }>(
    `SELECT status, COUNT(*) AS n FROM contents
      WHERE deleted_at IS NULL AND status != 'published'
      GROUP BY status`,
  );
  const counts = Object.fromEntries(rows.map((r) => [r.status, r.n])) as Record<string, number>;
  const published =
    queryOne<{ n: number }>(
      `SELECT COUNT(*) AS n FROM contents
        WHERE deleted_at IS NULL AND status = 'published' AND publish_date LIKE ?`,
      month + "-%",
    )?.n ?? 0;
  return {
    planning: counts.planning ?? 0,
    making: counts.making ?? 0,
    review: counts.review ?? 0,
    publishedThisMonth: published,
  };
}

export type WeekTask = {
  id: number;
  title: string;
  due_date: string;
  status: "todo" | "doing" | "done";
  priority: "high" | "normal" | "low";
  assignee_id: number | null;
  service_id: number | null; // 콘텐츠에 연결된 업무면 그 콘텐츠의 서비스
};

// 기간 안에 마감인 팀 전체 업무 (타임라인용)
export function weekTasks(from: string, to: string): WeekTask[] {
  return queryAll<WeekTask>(
    `SELECT t.id, t.title, t.due_date, t.status, t.priority, t.assignee_id, c.service_id
       FROM tasks t LEFT JOIN contents c ON c.id = t.content_id
      WHERE t.deleted_at IS NULL AND t.due_date BETWEEN ? AND ?
      ORDER BY t.status = 'done',
               CASE t.priority WHEN 'high' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END, t.id`,
    from,
    to,
  );
}

export type RecentIdea = {
  id: number;
  title: string;
  body: string;
  service_id: number | null;
  source: string;
  format: string;
  status: string;
  created_at: string;
};

// 최근 등록된 소재
export function recentIdeas(limit = 5): RecentIdea[] {
  return queryAll<RecentIdea>(
    `SELECT id, title, body, service_id, source, format, status, created_at FROM ideas
      WHERE deleted_at IS NULL
      ORDER BY created_at DESC, id DESC LIMIT ?`,
    limit,
  );
}
