"use client";

import { useRef, useTransition } from "react";
import { addContentTask, deleteContent, saveContent } from "@/app/(main)/calendar/actions";
import { CHANNELS, CONTENT_STATUSES, FORMATS } from "@/lib/content-options";
import type { ContentItem, LinkedTaskItem, Member, ServiceItem } from "./types";

const TASK_STATUS = { todo: "할 일", doing: "진행 중", done: "완료" } as const;

// 콘텐츠를 누르면 뜨는 상세·수정 창 (content가 없으면 새 콘텐츠)
export default function ContentDialog({
  content,
  defaultDate,
  services,
  members,
  meId,
  linkedTasks,
  onClose,
}: {
  content: ContentItem | null;
  defaultDate: string;
  services: ServiceItem[];
  members: Member[];
  meId: number;
  linkedTasks: LinkedTaskItem[];
  onClose: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const taskInput = useRef<HTMLInputElement>(null);

  const field = "w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900";
  const label = "mb-1 block text-xs font-medium text-gray-500";

  function addTask() {
    const title = taskInput.current?.value ?? "";
    if (!content || !title.trim()) return;
    startTransition(async () => {
      await addContentTask(content.id, title);
      if (taskInput.current) taskInput.current.value = "";
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 border border-gray-100 shadow-[0_8px_30px_rgba(15,23,42,0.12)]"
      >
        <form
          action={(fd) =>
            startTransition(async () => {
              await saveContent(fd);
              onClose();
            })
          }
        >
          <h2 className="mb-4 text-base font-bold">{content ? "콘텐츠 수정" : "새 콘텐츠"}</h2>
          {content && <input type="hidden" name="id" value={content.id} />}

          <label className={label}>제목</label>
          <input name="title" defaultValue={content?.title} required autoFocus className={`${field} mb-4`} />

          <div className="mb-4 grid grid-cols-2 gap-3">
            <div>
              <label className={label}>서비스</label>
              <select name="service_id" defaultValue={content?.service_id ?? services[0]?.id} className={field}>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label}>발행일</label>
              <input type="date" name="publish_date" defaultValue={content?.publish_date ?? defaultDate} required className={field} />
            </div>
            <div>
              <label className={label}>채널</label>
              <select name="channel" defaultValue={content?.channel ?? "instagram"} className={field}>
                {Object.entries(CHANNELS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label}>형식</label>
              <select name="format" defaultValue={content?.format ?? "cardnews"} className={field}>
                {Object.entries(FORMATS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label}>담당자</label>
              <select name="owner_id" defaultValue={content?.owner_id ?? meId} className={field}>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label}>상태</label>
              <select name="status" defaultValue={content?.status ?? "planning"} className={field}>
                {Object.entries(CONTENT_STATUSES).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
          </div>

          <label className={label}>발행 링크 (발행 후 입력)</label>
          <input name="url" type="url" defaultValue={content?.url} placeholder="https://" className={`${field} mb-4`} />

          <label className={label}>메모 (기획 내용, 캡션 초안 등)</label>
          <textarea name="memo" defaultValue={content?.memo} rows={4} className={`${field} mb-5`} />

          <div className="flex items-center justify-between">
            {content ? (
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  if (!confirm("이 콘텐츠를 삭제할까요? (휴지통에서 되살릴 수 있어요)")) return;
                  startTransition(async () => {
                    await deleteContent(content.id);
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

        {/* 이 콘텐츠의 업무 (저장된 콘텐츠에만 표시) */}
        {content && (
          <section className="mt-6 border-t border-gray-100 pt-4">
            <h3 className="mb-2 text-xs font-medium text-gray-500">이 콘텐츠의 업무</h3>
            <ul className="mb-3 space-y-1">
              {linkedTasks.length === 0 && <li className="text-sm text-gray-400">아직 업무가 없어요.</li>}
              {linkedTasks.map((t) => (
                <li key={t.id} className="flex items-center justify-between text-sm">
                  <span className={t.status === "done" ? "text-gray-400 line-through" : ""}>{t.title}</span>
                  <span className="text-xs text-gray-500">
                    {members.find((m) => m.id === t.assignee_id)?.name} · {TASK_STATUS[t.status]}
                  </span>
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              <input
                ref={taskInput}
                placeholder="예: 원고 작성, 디자인, 검수"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTask();
                  }
                }}
                className="flex-1 rounded-md border border-gray-300 px-3 py-1.5 text-sm outline-none focus:border-gray-900"
              />
              <button
                type="button"
                onClick={addTask}
                disabled={pending}
                className="rounded-md border border-gray-300 px-3 text-sm text-gray-700 hover:bg-gray-100"
              >
                업무 추가
              </button>
            </div>
            <p className="mt-1 text-xs text-gray-400">담당자는 콘텐츠 담당자, 마감일은 발행일로 자동 지정돼요.</p>
          </section>
        )}
      </div>
    </div>
  );
}
