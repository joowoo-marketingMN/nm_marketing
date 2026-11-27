"use client";

import { useState } from "react";
import Character from "@/components/Character";
import { FORMATS, IDEA_SOURCES } from "@/lib/content-options";
import { shortDate } from "@/lib/dates";
import IdeaDialog from "./IdeaDialog";
import type { IdeaItem, Member, ServiceItem } from "./types";

// 소재 카드 목록 + 상세 창
export default function IdeaBoard({
  ideas,
  services,
  members,
  meId,
  today,
  emptyText,
}: {
  ideas: IdeaItem[];
  services: ServiceItem[];
  members: Member[];
  meId: number;
  today: string;
  emptyText: string;
}) {
  const [editing, setEditing] = useState<IdeaItem | "new" | null>(null);
  const serviceOf = (id: number | null) => services.find((s) => s.id === id);
  const memberOf = (id: number | null) => members.find((m) => m.id === id);

  return (
    <>
      <div className="mb-4 flex justify-end">
        <button
          onClick={() => setEditing("new")}
          className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700"
        >
          + 소재 추가
        </button>
      </div>

      {ideas.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-gray-300 py-8 text-center">
          <Character name="calendar" size={110} />
          <p className="mt-1 text-sm text-gray-500">{emptyText}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {ideas.map((idea) => {
            const service = serviceOf(idea.service_id);
            return (
              <button
                key={idea.id}
                onClick={() => setEditing(idea)}
                className="flex flex-col rounded-2xl border border-gray-100 bg-white p-4 text-left shadow-[0_1px_4px_rgba(15,23,42,0.08)] transition hover:shadow-[0_3px_10px_rgba(15,23,42,0.12)]"
              >
                <span className="mb-1 flex items-center gap-1.5 text-xs font-medium" style={{ color: service?.color }}>
                  <span className="h-2 w-2 rounded-full" style={{ background: service?.color ?? "#6b7280" }} />
                  {service?.name}
                </span>
                <span className="mb-1 break-keep font-medium">{idea.title}</span>
                {idea.body && <span className="mb-3 line-clamp-2 text-sm text-gray-500">{idea.body}</span>}
                <span className="mt-auto flex flex-wrap gap-1.5 text-xs">
                  <span className="rounded bg-gray-100 px-1.5 py-0.5 text-gray-600">{FORMATS[idea.format]}</span>
                  <span className="rounded bg-gray-100 px-1.5 py-0.5 text-gray-600">출처: {IDEA_SOURCES[idea.source]}</span>
                  {idea.status === "scheduled" && idea.publish_date && (
                    <span className="rounded bg-blue-50 px-1.5 py-0.5 text-blue-700">📅 {shortDate(idea.publish_date)}</span>
                  )}
                </span>
                <span className="mt-2 text-xs text-gray-400">
                  {memberOf(idea.created_by)?.name} · {shortDate(idea.created_at.slice(0, 10))}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {editing && (
        <IdeaDialog
          key={editing === "new" ? "new" : editing.id}
          idea={editing === "new" ? null : editing}
          services={services}
          members={members}
          meId={meId}
          today={today}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
