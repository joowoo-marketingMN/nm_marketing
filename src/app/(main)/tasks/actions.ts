"use server";

// 업무 관리 화면에서 버튼을 누를 때 서버에서 실행되는 기능들
import { revalidatePath } from "next/cache";
import { requireUser, listUsers } from "@/lib/auth";
import { todayStr } from "@/lib/dates";
import * as tasks from "@/lib/tasks";

const refresh = () => {
  revalidatePath("/tasks");
  revalidatePath("/");
};

// ── 입력값 검사 ─────────────────────────────
function cleanTitle(v: unknown) {
  const s = String(v ?? "").trim().slice(0, 200);
  if (!s) throw new Error("제목을 입력해 주세요.");
  return s;
}
function cleanDate(v: unknown) {
  const s = String(v ?? "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}
function cleanStatus(v: unknown): tasks.Status {
  return tasks.STATUSES.includes(v as tasks.Status) ? (v as tasks.Status) : "todo";
}
function cleanPriority(v: unknown): tasks.Priority {
  return tasks.PRIORITIES.includes(v as tasks.Priority) ? (v as tasks.Priority) : "normal";
}
function cleanAssignee(v: unknown) {
  const id = Number(v);
  return listUsers().some((u) => u.id === id) ? id : null;
}
function cleanId(v: unknown) {
  const id = Number(v);
  if (!Number.isInteger(id) || id <= 0) throw new Error("잘못된 업무입니다.");
  return id;
}

// [오늘] 탭: 한 줄 빠른 추가 (담당자 = 나, 마감 = 오늘)
export async function quickAddToday(formData: FormData) {
  const user = await requireUser();
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  tasks.createTask({
    title: title.slice(0, 200),
    assigneeId: user.id,
    dueDate: todayStr(),
    priority: "normal",
    status: "todo",
    createdBy: user.id,
  });
  refresh();
}

// 체크박스: 완료 ↔ 할 일
export async function toggleDone(id: number, done: boolean) {
  await requireUser();
  tasks.setStatus(cleanId(id), done ? "done" : "todo");
  refresh();
}

// 칸반: 카드를 다른 칸으로 옮김
export async function moveStatus(id: number, status: string) {
  await requireUser();
  tasks.setStatus(cleanId(id), cleanStatus(status));
  refresh();
}

// 밀린 일을 오늘로 옮김
export async function moveToToday(id: number) {
  await requireUser();
  tasks.setDueDate(cleanId(id), todayStr());
  refresh();
}

// 업무 상세 창의 [저장] (id가 없으면 새로 만들기)
export async function saveTask(formData: FormData) {
  const user = await requireUser();
  const data = {
    title: cleanTitle(formData.get("title")),
    memo: String(formData.get("memo") ?? "").slice(0, 5000),
    assigneeId: cleanAssignee(formData.get("assignee_id")),
    dueDate: cleanDate(formData.get("due_date")),
    priority: cleanPriority(formData.get("priority")),
    status: cleanStatus(formData.get("status")),
  };
  const rawId = formData.get("id");
  if (rawId) {
    tasks.updateTask(cleanId(rawId), data);
  } else {
    tasks.createTask({ ...data, createdBy: user.id });
  }
  refresh();
}

// 삭제 (휴지통으로)
export async function deleteTask(id: number) {
  await requireUser();
  tasks.softDeleteTask(cleanId(id));
  refresh();
}
