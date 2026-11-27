"use client";

import Link from "next/link";
import { useTransition } from "react";
import { deleteIdea, saveIdea, scheduleIdea } from "@/app/(main)/ideas/actions";
import { CHANNELS, FORMATS, IDEA_SOURCES, IDEA_STATUSES } from "@/lib/content-options";
import { shortDate } from "@/lib/dates";
import type { IdeaItem, Member, ServiceItem } from "./types";

// 소재를 누르면 뜨는 상세·수정 창 (idea가 없으면 새 소재)
export default function IdeaDialog({
  idea,
  services,
  members,
  meId,
  today,
  onClose,
}: {
  idea: IdeaItem | null;
  services: ServiceItem[];
  members: Member[];
  meId: number;
  today: string;
  onClose: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const field = "w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900";
  const label = "mb-1 block text-xs font-medium text-gray-500";
  const scheduled = idea?.status === "scheduled";

  // 이미 캘린더에 등록된 소재는 상태 목록에서 '캘린더 등록됨'을 그대로 유지
  const statusOptions = Object.entries(IDEA_STATUSES).filter(([v]) => scheduled || v !== "scheduled");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 border border-gray-100 shadow-[0_8px_30px_rgba(15,23,42,0.12)]"
      >
        <form
          action={(fd) =>
            startTransition(async () => {
              await saveIdea(fd);
              onClose();
            })
          }
        >
          <h2 className="mb-4 text-base font-bold">{idea ? "소재 수정" : "새 소재"}</h2>
          {idea && <input type="hidden" name="id" value={idea.id} />}

          <label className={label}>제목</label>
          <input name="title" defaultValue={idea?.title} required autoFocus className={`${field} mb-4`} />

          <label className={label}>내용 (핵심 메시지, 구성 아이디어)</label>
          <textarea name="body" defaultValue={idea?.body} rows={5} className={field} />
          <p className="mb-4 mt-1 text-xs text-orange-600">고객사명·개인정보는 적지 마세요.</p>

          <div className="mb-4 grid grid-cols-2 gap-3">
            <div>
              <label className={label}>서비스</label>
              <select name="service_id" defaultValue={idea?.service_id ?? services[0]?.id} className={field}>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label}>추천 형식</label>
              <select name="format" defaultValue={idea?.format ?? "cardnews"} className={field}>
                {Object.entries(FORMATS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label}>출처</label>
              <select name="source" defaultValue={idea?.source ?? "own"} className={field}>
                {Object.entries(IDEA_SOURCES).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label}>상태</label>
              <select name="status" defaultValue={idea?.status ?? "candidate"} className={field}>
                {statusOptions.map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
          </div>

          <label className={label}>참고 링크 (선택)</label>
          <input name="ref_url" type="url" defaultValue={idea?.ref_url} placeholder="https://" className={`${field} mb-5`} />

          <div className="flex items-center justify-between">
            {idea ? (
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  if (!confirm("이 소재를 삭제할까요? (휴지통에서 되살릴 수 있어요)")) return;
                  startTransition(async () => {
                    await deleteIdea(idea.id);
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

        {/* 캘린더에 등록 (저장된 소재에만) */}
        {idea && (
          <section className="mt-6 border-t border-gray-100 pt-4">
            <h3 className="mb-2 text-xs font-medium text-gray-500">📅 캘린더에 등록</h3>
            {scheduled ? (
              <p className="text-sm text-gray-700">
                {idea.publish_date ? `${shortDate(idea.publish_date)}에 등록되어 있어요.` : "캘린더에 등록되어 있어요."}{" "}
                {idea.publish_date && (
                  <Link href={`/calendar?month=${idea.publish_date.slice(0, 7)}`} className="text-blue-600 underline">
                    캘린더에서 보기
                  </Link>
                )}
              </p>
            ) : (
              <form
                action={(fd) =>
                  startTransition(async () => {
                    await scheduleIdea(fd);
                    onClose();
                  })
                }
                className="flex flex-wrap items-end gap-2"
              >
                <input type="hidden" name="id" value={idea.id} />
                <div>
                  <label className={label}>발행일</label>
                  <input type="date" name="publish_date" defaultValue={today} required className="rounded-md border border-gray-300 px-2 py-1.5 text-sm" />
                </div>
                <div>
                  <label className={label}>채널</label>
                  <select name="channel" className="rounded-md border border-gray-300 px-2 py-1.5 text-sm">
                    {Object.entries(CHANNELS).map(([v, l]) => (
                      <option key={v} value={v}>{l}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={label}>담당자</label>
                  <select name="owner_id" defaultValue={meId} className="rounded-md border border-gray-300 px-2 py-1.5 text-sm">
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <button disabled={pending} className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
                  등록
                </button>
                <p className="w-full text-xs text-gray-400">제목·서비스·형식·내용이 그대로 캘린더 콘텐츠로 만들어져요. 수정한 내용은 먼저 [저장]하세요.</p>
              </form>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
