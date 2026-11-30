"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteMeeting, lineToIdea, saveMeeting } from "@/app/(main)/meetings/actions";
import { longKoreanDate } from "@/lib/dates";
import { parseMeetingBody } from "@/lib/meeting-lines";

type Meeting = {
  id: number;
  title: string;
  meeting_date: string;
  attendees: string;
  body: string;
  service_id: number | null;
  updated_by_name: string | null;
  updated_at: string;
};
type Service = { id: number; name: string; color: string };


export default function MeetingEditor({
  meeting,
  services,
  sentTitles,
  startEditing,
}: {
  meeting: Meeting;
  services: Service[];
  sentTitles: string[];
  startEditing: boolean;
}) {
  const [editing, setEditing] = useState(startEditing);
  const [pending, startTransition] = useTransition();
  const [busyLine, setBusyLine] = useState<number | null>(null);
  const router = useRouter();

  const field = "w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900";
  const label = "mb-1 block text-xs font-medium text-gray-500";
  const sent = new Set(sentTitles);
  const service = services.find((s) => s.id === meeting.service_id);
  const lines = parseMeetingBody(meeting.body);

  // ── 고치는 중 ────────────────────────────────────────────
  if (editing) {
    return (
      <form
        action={(fd) =>
          startTransition(async () => {
            const r = await saveMeeting(fd);
            if (!r.ok) {
              alert(r.message);
              return;
            }
            setEditing(false);
            router.replace(`/meetings/${meeting.id}`);
          })
        }
        className="rounded-xl border border-gray-100 bg-white p-6 shadow-[0_1px_4px_rgba(15,23,42,0.08)]"
      >
        <input type="hidden" name="id" value={meeting.id} />
        <input type="hidden" name="base_updated_at" value={meeting.updated_at} />

        <label className={label}>제목</label>
        <input
          name="title"
          defaultValue={meeting.title}
          required
          autoFocus
          placeholder="예) 12월 콘텐츠 월간 회의"
          className={`${field} mb-4`}
        />

        <div className="mb-4 grid grid-cols-3 gap-3">
          <div>
            <label className={label}>날짜</label>
            <input name="meeting_date" type="date" defaultValue={meeting.meeting_date} className={field} />
          </div>
          <div>
            <label className={label}>참석자</label>
            <input name="attendees" defaultValue={meeting.attendees} placeholder="김현정, 정재우" className={field} />
          </div>
          <div>
            <label className={label}>서비스 (선택)</label>
            <select name="service_id" defaultValue={meeting.service_id ?? ""} className={field}>
              <option value="">없음</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        </div>

        <label className={label}>회의 내용</label>
        <textarea
          name="body"
          defaultValue={meeting.body}
          rows={18}
          placeholder={"한 줄에 하나씩 적어주세요.\n\n- SCONchat 12월 인스타 주 2회\n- 전자문서 고객사례 영상 찍자\n- 홈페이지 리뉴얼 일정 공유"}
          className={`${field} mb-2 font-normal leading-7`}
        />
        <div className="mb-5 text-xs text-gray-400 break-keep">
          <p>
            <b className="font-semibold text-gray-500">[대괄호]</b>로 감싼 줄은 큰 제목,{" "}
            <b className="font-semibold text-gray-500">1.</b> 처럼 번호로 시작하는 줄은 중간 제목으로 보여요.
          </p>
          <p className="mt-0.5">저장한 뒤에는 내용 줄 옆의 [💡 소재로] 버튼으로 콘텐츠 소재에 바로 보낼 수 있어요.</p>
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (!confirm("이 회의록을 삭제할까요?")) return;
              startTransition(() => deleteMeeting(meeting.id));
            }}
            className="text-sm text-red-500 hover:text-red-700"
          >
            삭제
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded-md px-4 py-2 text-sm text-gray-600 hover:bg-gray-100"
            >
              취소
            </button>
            <button
              disabled={pending}
              className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-50"
            >
              {pending ? "저장 중…" : "저장"}
            </button>
          </div>
        </div>
      </form>
    );
  }

  // ── 읽는 중 ──────────────────────────────────────────────
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-[0_1px_4px_rgba(15,23,42,0.08)]">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <span>{longKoreanDate(meeting.meeting_date)}</span>
            {service && (
              <span className="flex items-center gap-1 text-gray-500">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: service.color }} />
                {service.name}
              </span>
            )}
          </div>
          <h1 className="mt-1 text-xl font-bold break-keep">
            {meeting.title || <span className="text-gray-400">제목 없는 회의록</span>}
          </h1>
          {meeting.attendees && <p className="mt-1 text-sm text-gray-500">참석 {meeting.attendees}</p>}
        </div>
        <button
          onClick={() => setEditing(true)}
          className="shrink-0 rounded-md border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          ✏️ 고치기
        </button>
      </div>

      <div className="mt-5 border-t border-gray-100 pt-5">
        {lines.every((l) => l.kind === "blank") ? (
          <p className="py-6 text-center text-sm text-gray-400 break-keep">
            아직 내용이 없어요. [✏️ 고치기]를 눌러 적어보세요.
          </p>
        ) : (
          <ul className="flex flex-col">
            {lines.map((line, i) => {
              if (line.kind === "blank") return <li key={i} className="h-3" />;

              // 큰 제목 [공통 논의 사항] — 점도 버튼도 없이 진하게
              if (line.kind === "heading") {
                return (
                  <li key={i} className={`px-2 text-sm font-bold text-gray-900 break-keep ${i === 0 ? "" : "mt-4"}`}>
                    {line.text}
                  </li>
                );
              }
              // 중간 제목 "1. …" — 점 없이 조금 진하게
              if (line.kind === "sub") {
                return (
                  <li key={i} className="mt-2 px-2 text-sm font-semibold text-gray-700 break-keep">
                    {line.text}
                  </li>
                );
              }

              const text = line.text;
              const already = sent.has(text.slice(0, 200));
              return (
                <li key={i} className="group ml-4 flex items-start gap-2 rounded-lg px-2 py-1 hover:bg-gray-50">
                  <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-gray-300" />
                  <span className="flex-1 text-sm leading-7 text-gray-600 break-keep">{text}</span>
                  {already ? (
                    <span className="mt-0.5 shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                      💡 소재로 보냄
                    </span>
                  ) : (
                    <button
                      disabled={busyLine !== null}
                      onClick={() => {
                        setBusyLine(i);
                        startTransition(async () => {
                          const r = await lineToIdea(meeting.id, text);
                          if (!r.ok) alert(r.message);
                          setBusyLine(null);
                        });
                      }}
                      className="mt-0.5 shrink-0 rounded-full border border-gray-200 px-2.5 py-0.5 text-xs text-gray-500 opacity-0 transition-opacity hover:bg-white hover:text-gray-900 group-hover:opacity-100 disabled:opacity-40"
                    >
                      {busyLine === i ? "보내는 중…" : "💡 소재로"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <p className="mt-5 border-t border-gray-100 pt-3 text-xs text-gray-400">
        {meeting.updated_by_name ?? "?"}님이 {meeting.updated_at.slice(0, 16).replace("-", ".").replace("-", ".")} 에 마지막으로 고쳤어요.
        {" "}두 사람이 함께 고칠 수 있어요.
      </p>
    </div>
  );
}
