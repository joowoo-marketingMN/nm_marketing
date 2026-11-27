"use client";

import { useState, useTransition } from "react";
import { moveStatus } from "@/app/(main)/tasks/actions";
import { dueLabel } from "@/lib/dates";
import TaskDialog from "./TaskDialog";
import { STATUS_LABEL, type Member, type TaskItem } from "./types";

const COLUMNS = ["todo", "doing", "done"] as const;

// [전체] 탭: 칸반 보드. 카드를 끌어서 다른 칸에 놓으면 상태가 바뀝니다.
export default function KanbanBoard({
  tasks,
  members,
  today,
  meId,
}: {
  tasks: TaskItem[];
  members: Member[];
  today: string;
  meId: number;
}) {
  // 화면에 바로 반영하기 위해 상태 변경을 잠시 기억해 둡니다.
  const [moved, setMoved] = useState<Record<number, TaskItem["status"]>>({});
  const [dragOver, setDragOver] = useState<string | null>(null);
  const [editing, setEditing] = useState<TaskItem | null | "new">(null);
  const [, startTransition] = useTransition();

  const memberOf = (id: number | null) => members.find((m) => m.id === id);
  const statusOf = (t: TaskItem) => moved[t.id] ?? t.status;

  function drop(status: TaskItem["status"], e: React.DragEvent) {
    e.preventDefault();
    setDragOver(null);
    const id = Number(e.dataTransfer.getData("text/plain"));
    const task = tasks.find((t) => t.id === id);
    if (!task || statusOf(task) === status) return;
    setMoved((m) => ({ ...m, [id]: status }));
    startTransition(() => moveStatus(id, status));
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <button
          onClick={() => setEditing("new")}
          className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700"
        >
          + 업무 추가
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {COLUMNS.map((col) => {
          const items = tasks.filter((t) => statusOf(t) === col);
          return (
            <section
              key={col}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(col);
              }}
              onDragLeave={() => setDragOver(null)}
              onDrop={(e) => drop(col, e)}
              className={`min-h-64 rounded-lg p-3 transition-colors ${
                dragOver === col ? "bg-blue-50 ring-2 ring-blue-200" : "bg-gray-50"
              }`}
            >
              <h3 className="mb-3 px-1 text-sm font-medium text-gray-600">
                {STATUS_LABEL[col]} <span className="text-gray-400">{items.length}</span>
                {col === "done" && <span className="ml-1 text-xs text-gray-400">(최근 2주)</span>}
              </h3>

              <div className="flex flex-col gap-2">
                {items.map((t) => {
                  const member = memberOf(t.assignee_id);
                  const due = dueLabel(t.due_date, today);
                  const done = col === "done";
                  const high = t.priority === "high" && !done;
                  const low = t.priority === "low";
                  return (
                    <article
                      key={t.id}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData("text/plain", String(t.id))}
                      onClick={() => setEditing(t)}
                      className={`cursor-grab rounded-xl border bg-white p-3 shadow-[0_1px_4px_rgba(15,23,42,0.08)] transition hover:shadow-[0_3px_10px_rgba(15,23,42,0.12)] active:cursor-grabbing ${
                        high ? "border-red-200" : "border-gray-100"
                      } ${low || done ? "opacity-60" : ""} ${low ? "border-dashed" : ""}`}
                    >
                      {high && (
                        <span className="mb-1 inline-block rounded bg-red-50 px-1.5 py-0.5 text-xs font-medium text-red-600">
                          긴급
                        </span>
                      )}
                      <p className={`text-sm font-medium ${done ? "line-through" : ""}`}>{t.title}</p>
                      <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                        {member && (
                          <span className="flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full" style={{ background: member.color }} />
                            {member.name}
                          </span>
                        )}
                        {due.text && !done && (
                          <span className={due.overdue ? "font-medium text-red-600" : ""}>
                            · {due.text}
                            {due.overdue && " ⚠"}
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {editing && (
        <TaskDialog
          task={editing === "new" ? null : editing}
          members={members}
          defaultAssigneeId={meId}
          onClose={() => {
            setEditing(null);
            setMoved({});
          }}
        />
      )}
    </>
  );
}
