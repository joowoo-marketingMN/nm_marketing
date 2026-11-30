import Link from "next/link";
import Character from "@/components/Character";
import { CONTENT_STATUSES, FORMATS, type ContentStatus, type Format } from "@/lib/content-options";
import { addDays } from "@/lib/dates";

type Service = { id: number; name: string; color: string };
type Member = { id: number; name: string; color: string };
type Content = {
  id: number;
  title: string;
  service_id: number | null;
  format: Format;
  publish_date: string | null;
  status: ContentStatus;
};
type Task = {
  id: number;
  title: string;
  due_date: string;
  status: "todo" | "doing" | "done";
  priority: "high" | "normal" | "low";
  assignee_id: number | null;
  service_id: number | null;
};

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
const NEUTRAL = "#94a3b8"; // 서비스가 없는 업무 색
const MAX_TASKS = 3; // 하루 칸에 보여줄 업무 수 (넘치면 +n)
// 양 끝의 주말(일·토) 칸은 조금 좁게, 가운데 평일 5칸은 넓게
const GRID = "grid-cols-[minmax(0,0.7fr)_repeat(5,minmax(0,1fr))_minmax(0,0.7fr)]";

// 이번 주 발행·업무 타임라인 (일~토 가로 배치, 서비스별 색 카드)
export default function WeekTimeline({
  weekStart,
  today,
  contents,
  tasks,
  services,
  members,
  prevHref,
  nextHref,
  thisWeekHref,
}: {
  weekStart: string;
  today: string;
  contents: Content[];
  tasks: Task[];
  services: Service[];
  members: Member[];
  prevHref: string;
  nextHref: string;
  thisWeekHref: string | null;
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const colorOf = (serviceId: number | null) => services.find((s) => s.id === serviceId)?.color ?? NEUTRAL;
  const memberOf = (id: number | null) => members.find((m) => m.id === id);
  const range = `${Number(days[0].slice(5, 7))}월 ${Number(days[0].slice(8))}일 – ${Number(days[6].slice(5, 7))}월 ${Number(days[6].slice(8))}일`;


  return (
    <div>
      {/* 제목 + 주 이동 */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">이번 주 일정</h2>
          <p className="mt-0.5 text-sm text-gray-500">{range}</p>
        </div>
        <div className="flex items-center gap-1">
          {thisWeekHref && (
            <Link href={thisWeekHref} className="mr-1 rounded-full border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50">
              이번 주
            </Link>
          )}
          <Link href={prevHref} className="flex h-9 w-9 items-center justify-center rounded-full text-lg text-gray-500 hover:bg-gray-100" title="지난주">
            ‹
          </Link>
          <Link href={nextHref} className="flex h-9 w-9 items-center justify-center rounded-full text-lg text-gray-500 hover:bg-gray-100" title="다음 주">
            ›
          </Link>
        </div>
      </div>

      {/* 이 주에 일정이 하나도 없으면 달력 캐릭터로 안내 */}
      {contents.length === 0 && tasks.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl bg-gray-50 py-8 text-center">
          <Character name="calendar" size={120} />
          <p className="mt-1 text-sm font-semibold text-gray-700">이 주에는 일정이 없어요</p>
          <p className="mt-1 text-xs text-gray-400">발행 캘린더나 업무 관리에서 일정을 추가해 보세요.</p>
        </div>
      ) : (
      <div className="overflow-x-auto">
        <div className="min-w-[700px]">
          {/* 요일 머리줄 */}
          <div className={`grid ${GRID}`}>
            {days.map((day, i) => {
              const isToday = day === today;
              return (
                <div key={day} className={`min-w-0 px-1 rounded-t-2xl pb-3 pt-2 text-center`}>
                  <div className={`text-sm font-medium ${isToday ? "text-blue-600" : i === 0 || i === 6 ? "text-gray-400" : "text-gray-500"}`}>
                    {WEEKDAYS[i]}
                  </div>
                  <div
                    className={`mx-auto mt-1 flex h-10 w-10 items-center justify-center rounded-full text-base font-bold ${
                      isToday ? "bg-blue-500 text-white" : "text-gray-800"
                    }`}
                  >
                    {Number(day.slice(8))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 발행 줄 */}
          <Lane label="📅 발행" days={days}>
            {days.map((day) => {
              const items = contents.filter((c) => c.publish_date === day);
              return (
                <div key={day} className={`min-w-0 px-1 flex flex-col gap-2 py-2`}>
                  {items.map((c) => {
                    const color = colorOf(c.service_id);
                    const done = c.status === "published";
                    return (
                      <Link
                        key={c.id}
                        href={`/calendar?month=${day.slice(0, 7)}`}
                        title={`${c.title} · ${FORMATS[c.format]} · ${CONTENT_STATUSES[c.status]}`}
                        className={`block rounded-2xl px-2.5 py-2.5 shadow-[0_1px_4px_rgba(15,23,42,0.08)] transition hover:shadow-[0_3px_10px_rgba(15,23,42,0.12)] ${done ? "opacity-50" : ""}`}
                        style={{ background: color + "1f" }}
                      >
                        <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold" style={{ color }}>
                          <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                          {CONTENT_STATUSES[c.status]}
                        </span>
                        <span className="line-clamp-3 break-keep text-sm font-semibold leading-snug text-gray-900">{c.title}</span>
                      </Link>
                    );
                  })}
                </div>
              );
            })}
          </Lane>

          {/* 업무 줄 */}
          <Lane label="✅ 업무" days={days}>
            {days.map((day) => {
              const items = tasks.filter((t) => t.due_date === day);
              const shown = items.slice(0, MAX_TASKS);
              return (
                <div key={day} className={`min-w-0 px-1 flex flex-col gap-2 rounded-b-2xl pb-3 pt-2`}>
                  {shown.map((t) => {
                    const color = colorOf(t.service_id);
                    const done = t.status === "done";
                    const member = memberOf(t.assignee_id);
                    return (
                      <Link
                        key={t.id}
                        href="/tasks?view=all"
                        title={`${t.title}${member ? ` · ${member.name}` : ""}`}
                        className={`block rounded-2xl border border-gray-100 bg-white px-2.5 py-2.5 shadow-[0_1px_4px_rgba(15,23,42,0.08)] transition hover:shadow-[0_3px_10px_rgba(15,23,42,0.12)] ${
                          done ? "opacity-45" : ""
                        }`}
                      >
                        {t.priority === "high" && !done && (
                          <span className="mb-1 inline-block rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-600">긴급</span>
                        )}
                        <span className={`line-clamp-3 block text-sm leading-snug ${done ? "text-gray-500 line-through" : "font-medium text-gray-800"}`}>
                          {t.title}
                        </span>
                        <span className="mt-1.5 flex items-center gap-1.5 whitespace-nowrap text-xs text-gray-500">
                          {/* 점 색 = 서비스 색 (서비스 없는 업무는 회색) */}
                          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />
                          {member?.name}
                        </span>
                      </Link>
                    );
                  })}
                  {items.length > MAX_TASKS && (
                    <Link href="/tasks?view=all" className="px-1 text-xs font-medium text-gray-500 hover:text-blue-600">
                      +{items.length - MAX_TASKS}개 더 보기
                    </Link>
                  )}
                </div>
              );
            })}
          </Lane>
        </div>
      </div>
      )}

      {/* 서비스 색 안내 */}
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-gray-500">
        {services.map((s) => (
          <span key={s.id} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
            {s.name}
          </span>
        ))}
      </div>
    </div>
  );
}

// 타임라인의 한 줄 (위쪽 작은 이름표 + 7칸)
function Lane({
  label,
  days,
  children,
}: {
  label: string;
  days: string[];
  children: React.ReactNode;
}) {
  return (
    <>
      <div className={`grid ${GRID} border-t border-dashed border-gray-200`}>
        {days.map((day, i) => (
          <div key={day} className="px-2.5 pt-3 text-sm font-semibold text-gray-500">
            {i === 0 ? label : " "}
          </div>
        ))}
      </div>
      <div className={`grid min-h-16 ${GRID}`}>{children}</div>
    </>
  );
}
