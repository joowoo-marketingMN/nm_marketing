"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import Character from "@/components/Character";
import { hideNews, newsToIdea, readAllNews, readNews, refreshNews } from "@/app/(main)/ideas/actions";
import { NEWS_TOPICS, type NewsTopic } from "@/lib/news-options";

export type NewsCard = {
  id: number;
  title: string;
  link: string;
  press: string;
  topic: NewsTopic;
  keyword: string;
  published_at: string;
  status: "new" | "read" | "hidden";
  idea_id: number | null;
};

function whenText(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const hours = (Date.now() - d.getTime()) / 36e5;
  if (hours < 24) return "오늘";
  if (hours < 48) return "어제";
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

export default function NewsBoard({
  items,
  includeRead,
  lastFetched,
}: {
  items: NewsCard[];
  includeRead: boolean;
  lastFetched: string | null;
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  const run = (fn: () => Promise<unknown>) => {
    setMessage("");
    startTransition(async () => {
      try {
        await fn();
      } catch (e) {
        setMessage(e instanceof Error ? e.message : "잠시 문제가 생겼어요.");
      }
    });
  };

  const onRefresh = () =>
    run(async () => {
      const r = await refreshNews();
      setMessage(
        r.added > 0
          ? `새 소식 ${r.added}건을 가져왔어요.`
          : "새로 올라온 소식이 없어요. (이미 다 가져왔습니다)",
      );
    });

  const lastText = lastFetched
    ? new Date(lastFetched).toLocaleString("ko-KR", {
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-gray-400 break-keep">
          {lastText ? `마지막으로 가져온 시각: ${lastText}` : "아직 소식을 가져온 적이 없어요."}
          <span className="ml-1">· 매주 월요일 아침 10시에 자동으로 모아요</span>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={includeRead ? "/ideas?status=news" : "/ideas?status=news&all=1"}
            className="rounded-md border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900"
          >
            {includeRead ? "안 본 소식만" : "읽은 것도 보기"}
          </Link>
          <button
            onClick={() => run(() => readAllNews())}
            disabled={pending}
            className="rounded-md border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 disabled:opacity-50"
          >
            모두 읽음
          </button>
          <button
            onClick={onRefresh}
            disabled={pending}
            className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-50"
          >
            {pending ? "가져오는 중…" : "🔄 지금 새로 가져오기"}
          </button>
        </div>
      </div>

      {message && (
        <p className="mb-3 rounded-lg bg-blue-50 px-4 py-2 text-sm text-blue-700 break-keep">{message}</p>
      )}

      {items.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-gray-300 py-8 text-center">
          <Character name="calendar" size={110} />
          <p className="mt-1 text-sm text-gray-500 break-keep">
            {includeRead
              ? "아직 모아둔 소식이 없어요. [지금 새로 가져오기]를 눌러보세요."
              : "안 본 소식이 없어요. 다음 월요일에 새 소식이 도착해요."}
          </p>
        </div>
      ) : (
        Object.entries(NEWS_TOPICS).map(([key, topic]) => {
          const rows = items.filter((n) => n.topic === key);
          if (rows.length === 0) return null;
          return (
            <section key={key} className="mb-6">
              <h3 className="mb-2 px-1 text-sm font-bold text-gray-700">
                {topic.emoji} {topic.label} <span className="text-gray-400">{rows.length}</span>
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {rows.map((n) => (
                  <article
                    key={n.id}
                    className="flex flex-col rounded-2xl border border-gray-100 bg-white p-4 shadow-[0_1px_4px_rgba(15,23,42,0.08)] transition hover:shadow-[0_3px_10px_rgba(15,23,42,0.12)]"
                  >
                    <div className="mb-2 flex items-center gap-2 text-xs text-gray-400">
                      {n.status === "new" && (
                        <span className="rounded-full bg-rose-50 px-2 py-0.5 font-medium text-rose-600">NEW</span>
                      )}
                      <span className="truncate">{n.press}</span>
                      <span>·</span>
                      <span className="shrink-0">{whenText(n.published_at)}</span>
                    </div>

                    <a
                      href={n.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => n.status === "new" && run(() => readNews(n.id))}
                      className="text-sm font-medium leading-relaxed break-keep hover:text-blue-600"
                    >
                      {n.title}
                    </a>

                    <span className="mt-2 self-start rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-500">
                      {n.keyword}
                    </span>

                    <div className="mt-3 flex items-center gap-2 border-t border-gray-100 pt-3">
                      {n.idea_id ? (
                        <span className="text-xs font-medium text-green-600">✓ 소재로 보냈어요</span>
                      ) : (
                        <button
                          onClick={() => run(() => newsToIdea(n.id))}
                          disabled={pending}
                          className="rounded-md bg-blue-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-600 disabled:opacity-50"
                        >
                          💡 소재로 보내기
                        </button>
                      )}
                      <button
                        onClick={() => run(() => hideNews(n.id))}
                        disabled={pending}
                        className="ml-auto text-xs text-gray-400 hover:text-gray-700 disabled:opacity-50"
                      >
                        숨기기
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        })
      )}
    </>
  );
}
