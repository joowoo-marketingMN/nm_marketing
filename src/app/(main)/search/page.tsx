import Link from "next/link";
import SearchBox from "@/components/SearchBox";
import { requireUser } from "@/lib/auth";
import { listServices } from "@/lib/contents";
import { shortDate } from "@/lib/dates";
import { searchAll, type SearchHit } from "@/lib/search";

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  await requireUser();
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").trim().slice(0, 100);
  const services = listServices();
  const results = q ? searchAll(q) : null;
  const total = results ? Object.values(results).reduce((n, list) => n + list.length, 0) : 0;

  const groups: { title: string; items: SearchHit[]; href: (h: SearchHit) => string; external?: boolean }[] = results
    ? [
        { title: "✅ 업무", items: results.tasks, href: () => "/tasks?view=all" },
        { title: "📅 콘텐츠", items: results.contents, href: (h) => `/calendar?view=list${h.sub ? `&month=${h.sub.slice(0, 7)}` : ""}` },
        { title: "💡 소재", items: results.ideas, href: () => `/ideas?q=${encodeURIComponent(q)}` },
        { title: "📝 회의록", items: results.meetings, href: (h) => `/meetings/${h.id}` },
        { title: "🗂 자료", items: results.assets, href: (h) => h.sub ?? "/assets", external: true },
      ]
    : [];

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">검색</h1>
        <SearchBox defaultValue={q} />
      </div>

      {!q ? (
        <p className="text-sm text-gray-400">찾고 싶은 단어를 입력하고 Enter를 누르세요.</p>
      ) : total === 0 ? (
        <p className="text-sm text-gray-400">&quot;{q}&quot; 검색 결과가 없어요.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {groups
            .filter((g) => g.items.length > 0)
            .map((g) => (
              <section key={g.title} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-[0_1px_4px_rgba(15,23,42,0.08)]">
                <h2 className="mb-3 text-sm font-bold">
                  {g.title} <span className="font-normal text-gray-400">{g.items.length}</span>
                </h2>
                <ul className="space-y-1">
                  {g.items.map((h) => {
                    const color = services.find((s) => s.id === h.service_id)?.color ?? "#94a3b8";
                    return (
                      <li key={h.id}>
                        <Link
                          href={g.href(h)}
                          target={g.external ? "_blank" : undefined}
                          rel={g.external ? "noopener noreferrer" : undefined}
                          className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-gray-50"
                        >
                          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />
                          <span className="flex-1 break-keep">{h.title}</span>
                          {h.sub && !g.external && /^\d{4}-\d{2}-\d{2}$/.test(h.sub) && (
                            <span className="shrink-0 text-xs text-gray-400">{shortDate(h.sub)}</span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
        </div>
      )}
    </>
  );
}
