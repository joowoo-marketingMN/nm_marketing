import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import TodayView from "@/components/tasks/TodayView";
import KanbanBoard from "@/components/tasks/KanbanBoard";
import { listUsers, requireUser } from "@/lib/auth";
import { todayStr } from "@/lib/dates";
import { boardTasks, myOverdueTasks, myTasksForDay } from "@/lib/tasks";

export default async function TasksPage({ searchParams }: PageProps<"/tasks">) {
  const me = await requireUser();
  const params = await searchParams;
  const view = params.view === "all" ? "all" : "today";
  const members = listUsers().map(({ id, name, color }) => ({ id, name, color }));
  const assigneeFilter = members.find((m) => String(m.id) === params.assignee)?.id ?? null;
  const today = todayStr();

  const tab = (active: boolean) =>
    `rounded-md px-4 py-1.5 text-sm ${active ? "bg-white font-medium" : "text-gray-500 hover:text-gray-900"}`;
  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1 text-xs ${active ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 text-gray-600 hover:bg-gray-100"}`;

  return (
    <>
      <PageHeader title="✅ 업무 관리" />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <nav className="inline-flex rounded-lg bg-gray-100 p-1">
          <Link href="/tasks" className={tab(view === "today")}>오늘</Link>
          <Link href="/tasks?view=all" className={tab(view === "all")}>전체</Link>
        </nav>

        {view === "all" && (
          <div className="flex gap-2">
            <Link href="/tasks?view=all" className={chip(!assigneeFilter)}>전체</Link>
            {members.map((m) => (
              <Link key={m.id} href={`/tasks?view=all&assignee=${m.id}`} className={chip(assigneeFilter === m.id)}>
                {m.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      {view === "today" ? (
        <TodayView
          today={today}
          tasks={myTasksForDay(me.id, today)}
          overdue={myOverdueTasks(me.id, today)}
          members={members}
          meId={me.id}
        />
      ) : (
        <KanbanBoard
          key={assigneeFilter ?? "all"}
          tasks={boardTasks(assigneeFilter)}
          members={members}
          today={today}
          meId={me.id}
        />
      )}
    </>
  );
}
