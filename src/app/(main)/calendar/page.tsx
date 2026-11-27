import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import CalendarBoard from "@/components/calendar/CalendarBoard";
import CalendarFilters from "@/components/calendar/CalendarFilters";
import { listUsers, requireUser } from "@/lib/auth";
import { CHANNELS } from "@/lib/content-options";
import { contentsBetween, listServices, tasksForContents } from "@/lib/contents";
import { monthGrid, shiftMonth, todayStr } from "@/lib/dates";

export default async function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  const me = await requireUser();
  const params = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

  const today = todayStr();
  const view = one(params.view) === "list" ? "list" : "month";
  const month = /^\d{4}-\d{2}$/.test(one(params.month)) ? one(params.month) : today.slice(0, 7);

  const services = listServices();
  const members = listUsers().map(({ id, name, color }) => ({ id, name, color }));
  const filter = {
    serviceId: services.find((s) => String(s.id) === one(params.service))?.id ?? null,
    channel: one(params.channel) in CHANNELS ? one(params.channel) : null,
    ownerId: members.find((m) => String(m.id) === one(params.owner))?.id ?? null,
  };

  // 월간 보기는 달력에 보이는 앞뒤 날짜까지, 리스트는 그 달만
  const grid = monthGrid(month);
  const [from, to] =
    view === "month" ? [grid[0], grid[grid.length - 1]] : [month + "-01", month + "-31"];
  const contents = contentsBetween(from, to, filter);
  const linkedTasks = tasksForContents(contents.map((c) => c.id));

  // 주소(URL) 만들기: 현재 필터는 유지하고 일부만 바꿈
  const href = (changes: Record<string, string>) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...params, ...changes })) {
      const value = one(v);
      if (value) q.set(k, value);
    }
    return `/calendar?${q.toString()}`;
  };

  const [y, m] = month.split("-");
  const tab = (active: boolean) =>
    `rounded-md px-4 py-1.5 text-sm ${active ? "bg-white font-medium" : "text-gray-500 hover:text-gray-900"}`;

  return (
    <>
      <PageHeader title="📅 발행 캘린더" />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <nav className="inline-flex rounded-lg bg-gray-100 p-1">
            <Link href={href({ view: "" })} className={tab(view === "month")}>월간</Link>
            <Link href={href({ view: "list" })} className={tab(view === "list")}>리스트</Link>
          </nav>
          <div className="flex items-center gap-1">
            <Link href={href({ month: shiftMonth(month, -1) })} className="rounded px-2 py-1 text-gray-500 hover:bg-gray-100">◀</Link>
            <span className="w-28 text-center font-bold">{y}년 {Number(m)}월</span>
            <Link href={href({ month: shiftMonth(month, 1) })} className="rounded px-2 py-1 text-gray-500 hover:bg-gray-100">▶</Link>
            {month !== today.slice(0, 7) && (
              <Link href={href({ month: "" })} className="ml-1 rounded border border-gray-300 px-2 py-0.5 text-xs text-gray-600 hover:bg-gray-100">
                오늘
              </Link>
            )}
          </div>
        </div>
        <CalendarFilters services={services} members={members} />
      </div>

      <CalendarBoard
        view={view}
        month={month}
        today={today}
        contents={contents}
        services={services}
        members={members}
        meId={me.id}
        linkedTasks={linkedTasks}
      />
    </>
  );
}
