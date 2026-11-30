import "server-only";
import { queryAll } from "./db";

export type SearchHit = { id: number; title: string; sub: string | null; service_id: number | null };

// 통합 검색: 업무·콘텐츠·소재·회의록·자료의 제목과 메모/내용에서 찾습니다. (각 20개까지)
export function searchAll(q: string) {
  const like = `%${q}%`;
  return {
    tasks: queryAll<SearchHit>(
      `SELECT t.id, t.title, t.due_date AS sub, c.service_id FROM tasks t
         LEFT JOIN contents c ON c.id = t.content_id
        WHERE t.deleted_at IS NULL AND (t.title LIKE ? OR t.memo LIKE ?)
        ORDER BY t.due_date DESC LIMIT 20`,
      like,
      like,
    ),
    contents: queryAll<SearchHit>(
      `SELECT id, title, publish_date AS sub, service_id FROM contents
        WHERE deleted_at IS NULL AND (title LIKE ? OR memo LIKE ?)
        ORDER BY publish_date DESC LIMIT 20`,
      like,
      like,
    ),
    ideas: queryAll<SearchHit>(
      `SELECT id, title, substr(created_at, 1, 10) AS sub, service_id FROM ideas
        WHERE deleted_at IS NULL AND (title LIKE ? OR body LIKE ?)
        ORDER BY created_at DESC LIMIT 20`,
      like,
      like,
    ),
    meetings: queryAll<SearchHit>(
      `SELECT id, title, meeting_date AS sub, service_id FROM meetings
        WHERE deleted_at IS NULL AND (title LIKE ? OR body LIKE ? OR attendees LIKE ?)
        ORDER BY meeting_date DESC LIMIT 20`,
      like,
      like,
      like,
    ),
    assets: queryAll<SearchHit>(
      `SELECT id, title, url AS sub, service_id FROM assets
        WHERE deleted_at IS NULL AND (title LIKE ? OR memo LIKE ?)
        ORDER BY updated_at DESC LIMIT 20`,
      like,
      like,
    ),
  };
}
