"use client";

import { useState, useTransition } from "react";
import { toggleDone } from "@/app/(main)/tasks/actions";
import Character from "@/components/Character";

type Item = { id: number; title: string; status: string; priority: string };

// 대시보드의 '오늘 할 일' — 여기서 바로 체크할 수 있어요.
// 체크해도 그 자리에 그대로 두고(실수로 다른 항목을 누르지 않도록),
// 화면을 다시 열면 완료한 일은 아래 '완료 n개 보기'로 정리됩니다.
export default function TodayChecklist({ tasks }: { tasks: Item[] }) {
  const [, startTransition] = useTransition();
  // 화면을 처음 열었을 때 안 끝났던 일들
  const [openIds] = useState(() => tasks.filter((t) => t.status !== "done").map((t) => t.id));

  const open = openIds
    .map((id) => tasks.find((t) => t.id === id))
    .filter((t): t is Item => Boolean(t));
  const finished = tasks.filter((t) => !openIds.includes(t.id));

  const row = (t: Item) => {
    const done = t.status === "done";
    return (
      <li key={t.id}>
        <label className="flex cursor-pointer items-center gap-2.5 rounded px-1 py-1.5 text-sm hover:bg-gray-50">
          <input
            type="checkbox"
            checked={done}
            onChange={(e) => startTransition(() => toggleDone(t.id, e.target.checked))}
            className="h-4 w-4 accent-gray-900"
          />
          {t.priority === "high" && !done && (
            <span className="rounded bg-red-50 px-1.5 py-0.5 text-xs font-medium text-red-600">긴급</span>
          )}
          <span className={`break-keep ${done ? "text-gray-400 line-through" : ""}`}>{t.title}</span>
        </label>
      </li>
    );
  };

  // 오늘 할 일을 모두 끝내면 트로피 캐릭터가 나와요.
  const allDone = tasks.length > 0 && tasks.every((t) => t.status === "done");

  return (
    <>
      {allDone && (
        <div className="mb-2 flex flex-col items-center rounded-2xl bg-amber-50/60 py-3 text-center">
          <Character name="trophy" size={88} />
          <p className="text-sm font-semibold text-amber-800">오늘 할 일을 모두 끝냈어요!</p>
        </div>
      )}
      {open.length === 0 ? (
        !allDone && <p className="py-4 text-center text-sm text-gray-400">오늘 할 일이 없어요.</p>
      ) : (
        <ul className="space-y-0.5">{open.map(row)}</ul>
      )}
      {finished.length > 0 && (
        <details className="mt-2">
          <summary className="cursor-pointer px-1 text-xs text-gray-400 hover:text-gray-700">
            완료 {finished.length}개 보기
          </summary>
          <ul className="mt-1 space-y-0.5">{finished.map(row)}</ul>
        </details>
      )}
    </>
  );
}
