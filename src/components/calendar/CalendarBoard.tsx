"use client";

import { useState } from "react";
import { CHANNELS, CONTENT_STATUSES, FORMATS, STATUS_STYLE } from "@/lib/content-options";
import { monthGrid, shortDate } from "@/lib/dates";
import ContentDialog from "./ContentDialog";
import type { ContentItem, LinkedTaskItem, Member, ServiceItem } from "./types";

const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"];

// 발행 캘린더 본문: 월간 보기 / 리스트 보기 + 상세 창
export default function CalendarBoard({
  view,
  month,
  today,
  contents,
  services,
  members,
  meId,
  linkedTasks,
}: {
  view: "month" | "list";
  month: string;
  today: string;
  contents: ContentItem[];
  services: ServiceItem[];
  members: Member[];
  meId: number;
  linkedTasks: LinkedTaskItem[];
}) {
  // 열려 있는 상세 창: 기존 콘텐츠의 id, 또는 새로 만들 날짜
  const [openId, setOpenId] = useState<number | null>(null);
  const [newDate, setNewDate] = useState<string | null>(null);

  const serviceOf = (id: number | null) => services.find((s) => s.id === id);
  const memberOf = (id: number | null) => members.find((m) => m.id === id);
  const opened = contents.find((c) => c.id === openId) ?? null;

  const openNew = (date: string) => {
    setOpenId(null);
    setNewDate(date);
  };

  return (
    <>
      <div className="mb-3 flex justify-end">
        <button
          onClick={() => openNew(today.startsWith(month) ? today : month + "-01")}
          className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700"
        >
          + 콘텐츠 추가
        </button>
      </div>

      {view === "month" ? (
        <div className="overflow-x-auto">
          <div className="grid min-w-[560px] grid-cols-7 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-[0_1px_4px_rgba(15,23,42,0.08)]">
            {WEEKDAYS.map((w, i) => (
              <div
                key={w}
                className={`border-b border-gray-200 bg-gray-50 py-2 text-center text-xs font-medium ${
                  i === 5 ? "text-blue-500" : i === 6 ? "text-red-500" : "text-gray-500"
                }`}
              >
                {w}
              </div>
            ))}
            {monthGrid(month).map((day) => {
              const inMonth = day.startsWith(month);
              const items = contents.filter((c) => c.publish_date === day);
              return (
                <div
                  key={day}
                  onClick={() => openNew(day)}
                  className={`group min-h-28 cursor-pointer border-b border-r border-gray-100 p-1 hover:bg-gray-50 ${
                    inMonth ? "" : "bg-gray-50/60"
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between px-1">
                    <span
                      className={`text-xs ${
                        day === today
                          ? "rounded-full bg-gray-900 px-1.5 py-0.5 font-bold text-white"
                          : inMonth
                            ? "text-gray-700"
                            : "text-gray-300"
                      }`}
                    >
                      {Number(day.slice(8))}
                    </span>
                    <span className="text-xs text-gray-300 opacity-0 group-hover:opacity-100">+</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    {items.map((c) => {
                      const service = serviceOf(c.service_id);
                      const done = c.status === "published";
                      return (
                        <button
                          key={c.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            setNewDate(null);
                            setOpenId(c.id);
                          }}
                          title={`${c.title} · ${FORMATS[c.format]} · ${CONTENT_STATUSES[c.status]}`}
                          className={`rounded px-1.5 py-1 text-left text-xs leading-snug ${done ? "opacity-50" : ""}`}
                          style={{ background: (service?.color ?? "#6b7280") + "1f" }}
                        >
                          <span className="block break-keep">
                            {done && "✓ "}
                            {c.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-[0_1px_4px_rgba(15,23,42,0.08)]">
          <table className="w-full min-w-[700px] text-sm">
            <thead className="bg-gray-50 text-left text-xs text-gray-500">
              <tr>
                <th className="px-4 py-2 font-medium">발행일</th>
                <th className="px-4 py-2 font-medium">제목</th>
                <th className="px-4 py-2 font-medium">서비스</th>
                <th className="px-4 py-2 font-medium">채널 · 형식</th>
                <th className="px-4 py-2 font-medium">담당자</th>
                <th className="px-4 py-2 font-medium">상태</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {contents.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                    이 달에 등록된 콘텐츠가 없어요.
                  </td>
                </tr>
              )}
              {contents.map((c) => {
                const service = serviceOf(c.service_id);
                return (
                  <tr key={c.id} onClick={() => setOpenId(c.id)} className="cursor-pointer hover:bg-gray-50">
                    <td className={`whitespace-nowrap px-4 py-3 ${c.publish_date === today ? "font-bold" : ""}`}>
                      {c.publish_date && shortDate(c.publish_date)}
                    </td>
                    <td className="px-4 py-3 font-medium">{c.title}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: service?.color }} />
                        {service?.name}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                      {CHANNELS[c.channel]} · {FORMATS[c.format]}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">{memberOf(c.owner_id)?.name}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className={`rounded px-2 py-0.5 text-xs ${STATUS_STYLE[c.status]}`}>
                        {CONTENT_STATUSES[c.status]}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* 서비스 색 안내 */}
      <div className="mt-4 flex flex-wrap gap-3 text-xs text-gray-500">
        {services.map((s) => (
          <span key={s.id} className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
            {s.name}
          </span>
        ))}
      </div>

      {(opened || newDate) && (
        <ContentDialog
          key={opened ? `c${opened.id}` : `n${newDate}`}
          content={opened}
          defaultDate={newDate ?? today}
          services={services}
          members={members}
          meId={meId}
          linkedTasks={opened ? linkedTasks.filter((t) => t.content_id === opened.id) : []}
          onClose={() => {
            setOpenId(null);
            setNewDate(null);
          }}
        />
      )}
    </>
  );
}
