"use client";

import { useTransition } from "react";
import { saveTask, deleteTask } from "@/app/(main)/tasks/actions";
import { PRIORITY_LABEL, STATUS_LABEL, type Member, type TaskItem } from "./types";

// 업무를 클릭하면 뜨는 상세·수정 창 (task가 없으면 새 업무 만들기)
export default function TaskDialog({
  task,
  members,
  defaultAssigneeId,
  onClose,
}: {
  task: TaskItem | null;
  members: Member[];
  defaultAssigneeId: number;
  onClose: () => void;
}) {
  const [pending, startTransition] = useTransition();

  const field = "w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900";
  const label = "mb-1 block text-xs font-medium text-gray-500";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4"
      onClick={onClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        action={(fd) =>
          startTransition(async () => {
            await saveTask(fd);
            onClose();
          })
        }
        className="w-full max-w-md rounded-xl bg-white p-6 border border-gray-100 shadow-[0_8px_30px_rgba(15,23,42,0.12)]"
      >
        <h2 className="mb-4 text-base font-bold">{task ? "업무 수정" : "새 업무"}</h2>
        {task && <input type="hidden" name="id" value={task.id} />}

        <label className={label}>제목</label>
        <input name="title" defaultValue={task?.title} required autoFocus className={`${field} mb-4`} />

        <div className="mb-4 grid grid-cols-2 gap-3">
          <div>
            <label className={label}>담당자</label>
            <select name="assignee_id" defaultValue={task?.assignee_id ?? defaultAssigneeId} className={field}>
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={label}>마감일</label>
            <input type="date" name="due_date" defaultValue={task?.due_date ?? ""} className={field} />
          </div>
          <div>
            <label className={label}>우선순위</label>
            <select name="priority" defaultValue={task?.priority ?? "normal"} className={field}>
              {Object.entries(PRIORITY_LABEL).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={label}>상태</label>
            <select name="status" defaultValue={task?.status ?? "todo"} className={field}>
              {Object.entries(STATUS_LABEL).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>
        </div>

        <label className={label}>메모</label>
        <textarea name="memo" defaultValue={task?.memo} rows={4} className={`${field} mb-6`} />

        <div className="flex items-center justify-between">
          {task ? (
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                if (!confirm("이 업무를 삭제할까요? (휴지통에서 되살릴 수 있어요)")) return;
                startTransition(async () => {
                  await deleteTask(task.id);
                  onClose();
                });
              }}
              className="text-sm text-red-500 hover:text-red-700"
            >
              삭제
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="rounded-md px-4 py-2 text-sm text-gray-600 hover:bg-gray-100">
              취소
            </button>
            <button disabled={pending} className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-50">
              {pending ? "저장 중…" : "저장"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
