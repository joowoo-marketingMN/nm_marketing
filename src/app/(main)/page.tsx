import Link from "next/link";
import AutoRefresh from "@/components/AutoRefresh";
import Character from "@/components/Character";
import SearchBox from "@/components/SearchBox";
import TodayChecklist from "@/components/dashboard/TodayChecklist";
import WeekTimeline from "@/components/dashboard/WeekTimeline";
import { listUsers, requireUser } from "@/lib/auth";
import { FORMATS, IDEA_SOURCES, type Format, type IdeaSource } from "@/lib/content-options";
import { contentsBetween, listServices } from "@/lib/contents";
import { contentProgress, recentIdeas, weekTasks } from "@/lib/dashboard";
import { addDays, koreanDate, longKoreanDate, shortDate, todayStr, weekStartOf } from "@/lib/dates";
import { previewLines } from "@/lib/meeting-lines";
import { recentMeetings } from "@/lib/meetings";
import { countNewNews, ensureWeeklyNews } from "@/lib/news";
import { myOverdueTasks, myTasksForDay } from "@/lib/tasks";

// 흰색 둥근 카드
function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-3xl border border-gray-100 bg-white p-6 shadow-[0_1px_4px_rgba(15,23,42,0.08)] ${className}`}>{children}</section>;
}

function CardTitle({ title, href, linkText }: { title: string; href: string; linkText: string }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h2 className="text-base font-bold">{title}</h2>
      <Link href={href} className="text-xs text-gray-400 hover:text-blue-600">
        {linkText} ›
      </Link>
    </div>
  );
}

export default async function DashboardPage({ searchParams }: PageProps<"/">) {
  const me = await requireUser();
  const today = todayStr();
  const services = listServices();
  const members = listUsers().map(({ id, name, color }) => ({ id, name, color }));
  const serviceOf = (id: number | null) => services.find((s) => s.id === id);

  // 볼 주: ?week=YYYY-MM-DD (없으면 이번 주)
  const rawWeek = (await searchParams).week;
  const weekParam = Array.isArray(rawWeek) ? rawWeek[0] : rawWeek;
  const thisWeekStart = weekStartOf(today);
  const weekStart = weekParam && /^\d{4}-\d{2}-\d{2}$/.test(weekParam) ? weekStartOf(weekParam) : thisWeekStart;
  const weekEnd = addDays(weekStart, 6);

  const weekContents = contentsBetween(weekStart, weekEnd, { serviceId: null, channel: null, ownerId: null });
  const tasksThisWeek = weekTasks(weekStart, weekEnd);

  // 오른쪽: 오늘 할 일 + 진행 현황 (항상 '오늘'·'이번 주' 기준)
  const myToday = myTasksForDay(me.id, today);
  const overdue = myOverdueTasks(me.id, today);
  const currentWeekTasks = weekStart === thisWeekStart ? tasksThisWeek : weekTasks(thisWeekStart, addDays(thisWeekStart, 6));
  const done = currentWeekTasks.filter((t) => t.status === "done").length;
  const doing = currentWeekTasks.filter((t) => t.status === "doing").length;
  const todo = currentWeekTasks.length - done - doing;
  const percent = currentWeekTasks.length ? Math.round((done / currentWeekTasks.length) * 100) : 0;
  const progress = contentProgress(today.slice(0, 7));

  const ideas = recentIdeas(4);
  const meetings = recentMeetings(3);
  // 월요일 아침 10시가 지났는데 아직 안 모았으면 업계 소식을 모아 옵니다.
  await ensureWeeklyNews();
  const newsCount = countNewNews();

  return (
    <div className="mx-auto max-w-7xl">
      {/* 동료가 고친 내용이 새로고침 없이 보이도록 1분마다 최신 내용을 가져옵니다 */}
      <AutoRefresh seconds={60} />
      {/* 상단: 날짜 + 통합 검색 */}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Character name="laptop" size={64} />
          <div>
            <p className="text-sm text-gray-400">{longKoreanDate(today)}</p>
            <h1 className="mt-0.5 text-2xl font-bold">안녕하세요, {me.name}님</h1>
          </div>
        </div>
        <SearchBox />
      </header>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        {/* 중앙: 주간 타임라인 */}
        <Card>
          <WeekTimeline
            weekStart={weekStart}
            today={today}
            contents={weekContents}
            tasks={tasksThisWeek}
            services={services}
            members={members}
            prevHref={`/?week=${addDays(weekStart, -7)}`}
            nextHref={`/?week=${addDays(weekStart, 7)}`}
            thisWeekHref={weekStart === thisWeekStart ? null : "/"}
          />
        </Card>

        {/* 우측: 오늘 할 일 + 진행 현황 */}
        <div className="flex flex-col gap-6">
          <Card>
            <CardTitle title="오늘 할 일" href="/tasks" linkText="업무 관리" />
            <TodayChecklist tasks={myToday} />
            {overdue.length > 0 && (
              <Link href="/tasks" className="mt-3 flex items-center justify-between rounded-xl bg-orange-50 px-3 py-2 text-xs text-orange-700 hover:bg-orange-100">
                <span>밀린 일 {overdue.length}건</span>
                <span>›</span>
              </Link>
            )}
          </Card>

          <Card>
            <CardTitle title="이번 주 진행 현황" href="/tasks?view=all" linkText="칸반 보기" />
            <div className="mb-1 flex items-baseline gap-1">
              <span className="text-3xl font-bold text-gray-900">{done}</span>
              <span className="text-lg text-gray-300">/ {currentWeekTasks.length}</span>
              <span className="ml-auto text-sm font-semibold text-blue-600">{percent}%</span>
            </div>
            <p className="mb-3 text-xs text-gray-400">업무 완료</p>
            <div className="mb-5 h-2 overflow-hidden rounded-full bg-gray-100">
              <div className="h-full rounded-full bg-blue-500 transition-all" style={{ width: `${percent}%` }} />
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                ["할 일", todo, "bg-gray-50 text-gray-700"],
                ["진행 중", doing, "bg-blue-50 text-blue-700"],
                ["완료", done, "bg-green-50 text-green-700"],
              ].map(([label, n, tone]) => (
                <div key={label as string} className={`rounded-2xl py-2.5 ${tone}`}>
                  <div className="text-lg font-bold">{n}</div>
                  <div className="text-[11px] opacity-70">{label}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-between border-t border-gray-100 pt-3 text-xs text-gray-500">
              <span>
                검토 대기 <b className={progress.review ? "text-amber-600" : "text-gray-700"}>{progress.review}</b>
              </span>
              <span>
                이번 달 발행 <b className="text-green-700">{progress.publishedThisMonth}</b>
              </span>
            </div>
          </Card>
        </div>
      </div>

      {/* 하단: 최근 마케팅 인사이트 */}
      <section className="mt-6">
        <div className="mb-3 flex items-center justify-between px-1">
          <h2 className="text-base font-bold">최근 마케팅 인사이트</h2>
          <div className="flex items-center gap-3">
            {newsCount > 0 && (
              <Link
                href="/ideas?status=news"
                className="rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100 break-keep"
              >
                📰 새 업계 소식 {newsCount}건
              </Link>
            )}
            <Link
              href="/ideas/extract"
              className="rounded-full bg-blue-500 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-600"
            >
              ✨ 일일보고 넣기
            </Link>
            <Link href="/ideas" className="text-xs text-gray-400 hover:text-blue-600">
              콘텐츠 소재 ›
            </Link>
          </div>
        </div>
        {ideas.length === 0 ? (
          <Card className="text-center text-sm text-gray-400">아직 등록된 소재가 없어요.</Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {ideas.map((idea) => {
              const service = serviceOf(idea.service_id);
              const color = service?.color ?? "#94a3b8";
              return (
                <Link
                  key={idea.id}
                  href="/ideas"
                  className="flex flex-col rounded-3xl border border-gray-100 bg-white p-5 shadow-[0_1px_4px_rgba(15,23,42,0.08)] transition hover:shadow-[0_3px_10px_rgba(15,23,42,0.12)]"
                >
                  <span
                    className="mb-3 inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                    style={{ background: color + "1f", color }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
                    {service?.name ?? "기타"}
                  </span>
                  <span className="mb-1 line-clamp-2 break-keep text-sm font-semibold text-gray-900">{idea.title}</span>
                  {idea.body && <span className="mb-3 line-clamp-2 text-xs text-gray-400">{idea.body}</span>}
                  <span className="mt-auto flex items-center justify-between pt-2 text-[11px] text-gray-400">
                    <span>
                      {IDEA_SOURCES[idea.source as IdeaSource]} · {FORMATS[idea.format as Format]}
                    </span>
                    <span>{shortDate(idea.created_at.slice(0, 10))}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* 맨 아래: 최근 회의록 */}
      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between px-1">
          <h2 className="text-base font-bold">📝 최근 회의록</h2>
          <Link href="/meetings" className="text-xs text-gray-400 hover:text-blue-600">
            회의록 ›
          </Link>
        </div>
        {meetings.length === 0 ? (
          <Card className="text-center text-sm text-gray-400">
            아직 회의록이 없어요.{" "}
            <Link href="/meetings" className="font-medium text-blue-600 hover:underline">
              회의록 쓰러 가기
            </Link>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {meetings.map((m) => {
              const lines = previewLines(m.body, 99);
              return (
                <Link
                  key={m.id}
                  href={`/meetings/${m.id}`}
                  className="flex flex-col rounded-3xl border border-gray-100 bg-white p-5 shadow-[0_1px_4px_rgba(15,23,42,0.08)] transition hover:shadow-[0_3px_10px_rgba(15,23,42,0.12)]"
                >
                  <span className="mb-1.5 flex items-center gap-2 text-[11px] text-gray-400">
                    {koreanDate(m.meeting_date)}
                    {m.idea_count > 0 && (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-700">
                        💡 소재 {m.idea_count}
                      </span>
                    )}
                  </span>
                  <span className="mb-2 line-clamp-2 break-keep text-sm font-semibold text-gray-900">
                    {m.title || "제목 없는 회의록"}
                  </span>
                  {lines.length > 0 && (
                    <ul className="flex flex-col gap-1">
                      {lines.slice(0, 3).map((line, i) => (
                        <li key={i} className="flex items-start gap-1.5 text-xs text-gray-500">
                          <span className="mt-[6px] h-1 w-1 shrink-0 rounded-full bg-gray-300" />
                          <span className="line-clamp-1 break-keep">{line}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <span className="mt-auto pt-3 text-[11px] text-gray-400">
                    {lines.length > 3 && <>외 {lines.length - 3}줄 · </>}
                    {m.updated_by_name ?? "?"}님 수정
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
