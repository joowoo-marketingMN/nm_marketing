"use client";

import { useState, useTransition } from "react";
import { quickAddToday, toggleDone, moveToToday } from "@/app/(main)/tasks/actions";
import { dueLabel, koreanDate } from "@/lib/dates";
import TaskDialog from "./TaskDialog";
import type { Member, TaskItem } from "./types";

// [오늘] 탭: 내 할 일 체크리스트
export default function TodayView({
  today,
  tasks,
  overdue,
  members,
  meId,
}: {
  today: string;
  tasks: TaskItem[];
  overdue: TaskItem[];
  members: Member[];
  meId: number;
}) {
  const [editing, setEditing] = useState<TaskItem | null>(null);
  const [, startTransition] = useTransition();
  const doneCount = tasks.filter((t) => t.status === "done").length;

  // 체크해도 순서가 바뀌지 않도록, 화면을 연 순간의 순서를 기억합니다.
  // (새로 추가한 할 일은 맨 위에 보이고, 다시 열면 완료한 일이 아래로 정리돼요)
  const [order] = useState(() => tasks.map((t) => t.id));
  const position = (id: number) => order.indexOf(id);
  const sorted = [...tasks].sort((a, b) => position(a.id) - position(b.id));

  return (
    <div className="max-w-2xl">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-lg font-bold">{koreanDate(today)}</h2>
        <span className="text-sm text-gray-500">
          {doneCount} / {tasks.length} 완료
        </span>
      </div>

      {/* 한 줄 빠른 추가: 입력 후 Enter */}
      <form action={quickAddToday} className="mb-4 flex gap-2">
        <input
          name="title"
          placeholder="할 일을 입력하고 Enter"
          autoComplete="off"
          className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900"
        />
        <button className="rounded-md bg-gray-900 px-4 text-sm font-medium text-white hover:bg-gray-700">
          추가
        </button>
      </form>

      <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-100 bg-white shadow-[0_1px_4px_rgba(15,23,42,0.08)]">
        {tasks.length === 0 && (
          <li className="px-4 py-6 text-center text-sm text-gray-400">오늘 할 일이 없어요.</li>
        )}
        {sorted.map((t) => {
          const done = t.status === "done";
          return (
            <li key={t.id} className="flex items-center gap-3 px-4 py-3">
              <input
                type="checkbox"
                checked={done}
                onChange={(e) => startTransition(() => toggleDone(t.id, e.target.checked))}
                className="h-4 w-4 cursor-pointer accent-gray-900"
              />
              <button
                onClick={() => setEditing(t)}
                className={`flex-1 text-left text-sm ${done ? "text-gray-400 line-through" : ""}`}
              >
                {t.priority === "high" && !done && (
                  <span className="mr-2 rounded bg-red-50 px-1.5 py-0.5 text-xs font-medium text-red-600">긴급</span>
                )}
                {t.title}
              </button>
              {t.status === "doing" && <span className="text-xs text-blue-600">진행 중</span>}
            </li>
          );
        })}
      </ul>

      {overdue.length > 0 && (
        <details open className="mt-6">
          <summary className="cursor-pointer text-sm font-medium text-orange-600">
            밀린 일 ({overdue.length})
          </summary>
          <ul className="mt-2 divide-y divide-gray-100 rounded-lg border border-orange-200 bg-orange-50/40">
            {overdue.map((t) => (
              <li key={t.id} className="flex items-center gap-3 px-4 py-3">
                <input
                  type="checkbox"
                  onChange={() => startTransition(() => toggleDone(t.id, true))}
                  className="h-4 w-4 cursor-pointer accent-gray-900"
                />
                <button onClick={() => setEditing(t)} className="flex-1 text-left text-sm">
                  {t.title}
                </button>
                <span className="text-xs text-orange-600">{dueLabel(t.due_date, today).text}</span>
                <button
                  onClick={() => startTransition(() => moveToToday(t.id))}
                  className="rounded border border-gray-300 bg-white px-2 py-0.5 text-xs text-gray-600 hover:bg-gray-100"
                >
                  오늘로
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}

      {editing && (
        <TaskDialog task={editing} members={members} defaultAssigneeId={meId} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}
