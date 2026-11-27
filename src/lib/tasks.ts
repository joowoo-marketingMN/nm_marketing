import "server-only";
import { db, queryAll } from "./db";

export type Status = "todo" | "doing" | "done";
export type Priority = "high" | "normal" | "low";

export const STATUSES: Status[] = ["todo", "doing", "done"];
export const PRIORITIES: Priority[] = ["high", "normal", "low"];

export type Task = {
  id: number;
  title: string;
  memo: string;
  assignee_id: number | null;
  due_date: string | null;
  priority: Priority;
  status: Status;
  completed_at: string | null;
};

const COLUMNS =
  "id, title, memo, assignee_id, due_date, priority, status, completed_at";

// 정렬: 우선순위 높은 것 → 마감일 가까운 것 → 마감일 없는 것
const ORDER = `
  CASE priority WHEN 'high' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END,
  due_date IS NULL, due_date, id`;

// [오늘] 탭: 오늘 마감인 내 업무
export function myTasksForDay(userId: number, day: string): Task[] {
  return queryAll<Task>(
    `SELECT ${COLUMNS} FROM tasks
      WHERE deleted_at IS NULL AND assignee_id = ? AND due_date = ?
      ORDER BY status = 'done', ${ORDER}`,
    userId,
    day,
  );
}

// [오늘] 탭: 마감일이 지났는데 아직 안 끝난 내 업무
export function myOverdueTasks(userId: number, day: string): Task[] {
  return queryAll<Task>(
    `SELECT ${COLUMNS} FROM tasks
      WHERE deleted_at IS NULL AND assignee_id = ? AND due_date < ? AND status != 'done'
      ORDER BY ${ORDER}`,
    userId,
    day,
  );
}

// [전체] 탭: 칸반 보드용. 완료는 최근 14일 것만.
export function boardTasks(assigneeId: number | null): Task[] {
  const filter = assigneeId ? "AND assignee_id = ?" : "";
  const params = assigneeId ? [assigneeId] : [];
  return queryAll<Task>(
    `SELECT ${COLUMNS} FROM tasks
      WHERE deleted_at IS NULL ${filter}
        AND (status != 'done' OR completed_at >= datetime('now', 'localtime', '-14 days'))
      ORDER BY ${ORDER}`,
    ...params,
  );
}

export function createTask(t: {
  title: string;
  memo?: string;
  assigneeId: number | null;
  dueDate: string | null;
  priority: Priority;
  status: Status;
  createdBy: number;
}) {
  db.prepare(
    `INSERT INTO tasks (title, memo, assignee_id, due_date, priority, status, created_by, completed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, CASE WHEN ? = 'done' THEN datetime('now', 'localtime') END)`,
  ).run(
    t.title,
    t.memo ?? "",
    t.assigneeId,
    t.dueDate,
    t.priority,
    t.status,
    t.createdBy,
    t.status,
  );
}

export function updateTask(
  id: number,
  t: {
    title: string;
    memo: string;
    assigneeId: number | null;
    dueDate: string | null;
    priority: Priority;
    status: Status;
  },
) {
  db.prepare(
    `UPDATE tasks SET title = ?, memo = ?, assignee_id = ?, due_date = ?, priority = ?,
        completed_at = CASE
          WHEN ? = 'done' AND status != 'done' THEN datetime('now', 'localtime')
          WHEN ? != 'done' THEN NULL
          ELSE completed_at END,
        status = ?, updated_at = datetime('now', 'localtime')
      WHERE id = ? AND deleted_at IS NULL`,
  ).run(t.title, t.memo, t.assigneeId, t.dueDate, t.priority, t.status, t.status, t.status, id);
}

export function setStatus(id: number, status: Status) {
  db.prepare(
    `UPDATE tasks SET
        completed_at = CASE
          WHEN ? = 'done' AND status != 'done' THEN datetime('now', 'localtime')
          WHEN ? != 'done' THEN NULL
          ELSE completed_at END,
        status = ?, updated_at = datetime('now', 'localtime')
      WHERE id = ? AND deleted_at IS NULL`,
  ).run(status, status, status, id);
}

export function setDueDate(id: number, dueDate: string) {
  db.prepare(
    `UPDATE tasks SET due_date = ?, updated_at = datetime('now', 'localtime')
      WHERE id = ? AND deleted_at IS NULL`,
  ).run(dueDate, id);
}

// 바로 지우지 않고 휴지통으로 보냅니다.
export function softDeleteTask(id: number) {
  db.prepare(
    "UPDATE tasks SET deleted_at = datetime('now', 'localtime') WHERE id = ?",
  ).run(id);
}
