import "server-only";
import { db, queryAll, queryOne } from "./db";

export type Meeting = {
  id: number;
  title: string;
  meeting_date: string;
  attendees: string;
  body: string;
  service_id: number | null;
  created_by: number | null;
  updated_by: number | null;
  updated_by_name: string | null;
  created_at: string;
  updated_at: string;
};

export type MeetingRow = Meeting & { idea_count: number };

const SELECT = `
  SELECT m.id, m.title, m.meeting_date, m.attendees, m.body, m.service_id,
         m.created_by, m.updated_by, u.name AS updated_by_name,
         m.created_at, m.updated_at
    FROM meetings m LEFT JOIN users u ON u.id = m.updated_by`;

// 회의록 목록 (최근 회의가 위로). 검색어가 있으면 제목·내용에서 찾습니다.
export function listMeetings(q = ""): MeetingRow[] {
  const where = ["m.deleted_at IS NULL"];
  const params: string[] = [];
  if (q) {
    where.push("(m.title LIKE ? OR m.body LIKE ? OR m.attendees LIKE ?)");
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  return queryAll<MeetingRow>(
    `SELECT m.id, m.title, m.meeting_date, m.attendees, m.body, m.service_id,
            m.created_by, m.updated_by, u.name AS updated_by_name,
            m.created_at, m.updated_at,
            (SELECT COUNT(*) FROM ideas i
              WHERE i.meeting_id = m.id AND i.deleted_at IS NULL) AS idea_count
       FROM meetings m LEFT JOIN users u ON u.id = m.updated_by
      WHERE ${where.join(" AND ")}
      ORDER BY m.meeting_date DESC, m.id DESC`,
    ...params,
  );
}

// 대시보드 맨 아래에 보여줄 최근 회의록
export function recentMeetings(limit = 3): MeetingRow[] {
  return listMeetings().slice(0, limit);
}

export function getMeeting(id: number): Meeting | undefined {
  return queryOne<Meeting>(`${SELECT} WHERE m.id = ? AND m.deleted_at IS NULL`, id);
}

export type MeetingInput = {
  title: string;
  meeting_date: string;
  attendees: string;
  body: string;
  service_id: number | null;
};

export function createMeeting(m: MeetingInput, userId: number): number {
  const result = db
    .prepare(
      `INSERT INTO meetings (title, meeting_date, attendees, body, service_id, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(m.title, m.meeting_date, m.attendees, m.body, m.service_id, userId, userId);
  return Number(result.lastInsertRowid);
}

// 둘이 함께 고치는 메뉴라, 내가 화면을 연 뒤에 상대가 먼저 저장했으면 덮어쓰지 않고 알려줍니다.
export class MeetingConflict extends Error {
  constructor(public who: string) {
    super("다른 사람이 먼저 저장했습니다.");
  }
}

export function updateMeeting(id: number, m: MeetingInput, userId: number, baseUpdatedAt: string) {
  const now = getMeeting(id);
  if (!now) throw new Error("회의록을 찾을 수 없습니다.");
  if (baseUpdatedAt && now.updated_at !== baseUpdatedAt) {
    throw new MeetingConflict(now.updated_by_name ?? "다른 사람");
  }
  db.prepare(
    `UPDATE meetings SET title = ?, meeting_date = ?, attendees = ?, body = ?, service_id = ?,
            updated_by = ?, updated_at = datetime('now', 'localtime')
      WHERE id = ? AND deleted_at IS NULL`,
  ).run(m.title, m.meeting_date, m.attendees, m.body, m.service_id, userId, id);
}

export function softDeleteMeeting(id: number) {
  db.prepare("UPDATE meetings SET deleted_at = datetime('now', 'localtime') WHERE id = ?").run(id);
}

// 이 회의록에서 이미 소재로 보낸 줄들 (화면에서 ✓ 표시에 씁니다)
export function sentIdeaTitles(meetingId: number): string[] {
  return queryAll<{ title: string }>(
    "SELECT title FROM ideas WHERE meeting_id = ? AND deleted_at IS NULL",
    meetingId,
  ).map((r) => r.title);
}
