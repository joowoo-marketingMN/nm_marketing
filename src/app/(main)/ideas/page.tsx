import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import IdeaBoard from "@/components/ideas/IdeaBoard";
import IdeaFilters from "@/components/ideas/IdeaFilters";
import NewsBoard from "@/components/ideas/NewsBoard";
import { listUsers, requireUser } from "@/lib/auth";
import { IDEA_SOURCES, IDEA_STATUSES, type IdeaStatus } from "@/lib/content-options";
import { listServices } from "@/lib/contents";
import { todayStr } from "@/lib/dates";
import { countIdeasByStatus, listIdeas } from "@/lib/ideas";
import { countNewNews, ensureWeeklyNews, lastFetchedAt, listNews, newsStats } from "@/lib/news";

const EMPTY_TEXT: Record<IdeaStatus, string> = {
  candidate: "아직 후보 소재가 없어요. 떠오른 아이디어를 가볍게 적어두세요.",
  adopted: "채택한 소재가 없어요.",
  hold: "보류한 소재가 없어요.",
  scheduled: "캘린더에 등록한 소재가 없어요.",
};

export default async function IdeasPage({ searchParams }: PageProps<"/ideas">) {
  const me = await requireUser();
  const params = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

  // 업계 소식 탭인지 먼저 확인 (소재 4개 탭 + 소식 탭)
  const isNews = one(params.status) === "news";
  await ensureWeeklyNews(); // 월요일 10시가 지났는데 아직 안 모았으면 지금 모아요
  const newsCount = countNewNews();

  const status = (one(params.status) in IDEA_STATUSES ? one(params.status) : "candidate") as IdeaStatus;
  const services = listServices();
  const members = listUsers().map(({ id, name, color }) => ({ id, name, color }));
  const q = one(params.q).trim().slice(0, 100);

  const ideas = isNews
    ? []
    : listIdeas({
        status,
        serviceId: services.find((s) => String(s.id) === one(params.service))?.id ?? null,
        source: one(params.source) in IDEA_SOURCES ? one(params.source) : null,
        q,
      });
  const counts = countIdeasByStatus();

  // 탭을 바꿔도 서비스·출처·검색 필터는 유지
  const tabHref = (s: string) => {
    const next = new URLSearchParams();
    for (const key of ["service", "source", "q"]) if (one(params[key])) next.set(key, one(params[key]));
    if (s !== "candidate") next.set("status", s);
    return `/ideas?${next.toString()}`;
  };

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeader title="💡 콘텐츠 소재" description="아이디어를 모아두고, 괜찮은 소재는 캘린더로 보내요." />
        <Link
          href="/ideas/extract"
          className="rounded-full bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600"
        >
          ✨ 일일보고에서 소재 뽑기
        </Link>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <nav className="inline-flex flex-wrap rounded-lg bg-gray-100 p-1">
          {Object.entries(IDEA_STATUSES).map(([value, label]) => (
            <Link
              key={value}
              href={tabHref(value)}
              className={`rounded-md px-3 py-1.5 text-sm ${
                !isNews && status === value ? "bg-white font-medium" : "text-gray-500 hover:text-gray-900"
              }`}
            >
              {label} <span className="text-gray-400">{counts[value] ?? 0}</span>
            </Link>
          ))}
          <Link
            href="/ideas?status=news"
            className={`rounded-md px-3 py-1.5 text-sm ${
              isNews ? "bg-white font-medium" : "text-gray-500 hover:text-gray-900"
            }`}
          >
            📰 업계 소식
            {newsCount > 0 && (
              <span className="ml-1 rounded-full bg-rose-500 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                {newsCount}
              </span>
            )}
          </Link>
        </nav>
        {!isNews && <IdeaFilters services={services} />}
      </div>

      {isNews ? (
        <NewsBoard
          items={listNews(one(params.unread) !== "1")}
          includeRead={one(params.unread) !== "1"}
          lastFetched={lastFetchedAt()}
          stats={newsStats()}
        />
      ) : (
        <IdeaBoard
          key={status}
          ideas={ideas}
          services={services}
          members={members}
          meId={me.id}
          today={todayStr()}
          emptyText={q ? `"${q}" 검색 결과가 없어요.` : EMPTY_TEXT[status]}
        />
      )}
    </>
  );
}
