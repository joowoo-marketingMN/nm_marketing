import "server-only";
import { db, queryAll, queryOne } from "./db";
import { NEWS_TOPICS, type NewsTopic } from "./news-options";

// 업계 소식 모으기
// ─────────────────────────────────────────────────────────────
// 구글 뉴스의 "검색 결과 RSS"를 씁니다. 특정 언론사 몇 곳만 보는 것보다
// 검색어로 전체 언론을 훑는 쪽이 우리 서비스 관련 기사를 훨씬 잘 찾아내요.
// 돈은 들지 않고, API 키도 필요 없습니다.
// 주제·검색어 목록은 news-options.ts 에 있습니다.

export type NewsItem = {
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

const DAYS_BACK = 14; // 2주치까지만 (월요일에 못 봤어도 다음 주에 보이도록)
const PER_QUERY = 5; // 검색어 하나당 최대 몇 건까지 담을지 (너무 많으면 읽기 힘들어요)
const SAME_STORY = 0.4; // 제목이 이만큼 겹치면 "같은 사건을 쓴 다른 기사"로 보고 하나만 남김

// ── RSS 읽기 도우미 ──────────────────────────────────────────

function strip(s = ""): string {
  return s
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tag(block: string, name: string): string {
  const m = block.match(new RegExp("<" + name + "[^>]*>([\\s\\S]*?)</" + name + ">", "i"));
  return m ? strip(m[1]) : "";
}

// 제목을 낱말로 쪼갭니다. (같은 사건인지 견주어 보려고)
function titleWords(title: string): Set<string> {
  return new Set(
    title
      .replace(/\[[^\]]*\]/g, "")
      .split(/[^가-힣a-zA-Z0-9]+/)
      .filter((w) => w.length >= 2)
      .map((w) => w.toLowerCase()),
  );
}

// 두 제목이 얼마나 겹치는지 (0~1). 같은 사건을 여러 언론사가 쓴 기사를 찾아냅니다.
function overlap(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let hit = 0;
  for (const w of a) if (b.has(w)) hit += 1;
  return hit / Math.min(a.size, b.size);
}

// 저장용 짧은 비교 문자열 (나중에 들여다볼 때 참고용)
function titleKey(title: string): string {
  return title.replace(/[^가-힣a-zA-Z0-9]/g, "").toLowerCase().slice(0, 24);
}

// 구글 뉴스 제목은 "기사 제목 - 언론사" 형태라서 뒤쪽을 떼어냅니다.
function cleanTitle(title: string, press: string): string {
  if (press && title.endsWith(` - ${press}`)) return title.slice(0, -(press.length + 3)).trim();
  return title.replace(/\s-\s[^-]{2,20}$/, "").trim();
}

async function searchGoogleNews(query: string): Promise<
  { title: string; link: string; press: string; published: Date }[]
> {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=ko&gl=KR&ceid=KR:ko`;
  const res = await fetch(url, {
    headers: { "user-agent": "wiseMate/1.0 (internal marketing tool)" },
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const xml = await res.text();

  const since = Date.now() - DAYS_BACK * 24 * 60 * 60 * 1000;
  const out = [];
  for (const m of xml.matchAll(/<item[\s\S]*?<\/item>/gi)) {
    const block = m[0];
    const rawTitle = tag(block, "title");
    const link = tag(block, "link");
    const press = tag(block, "source");
    const published = new Date(tag(block, "pubDate"));
    if (!rawTitle || !link || isNaN(published.getTime()) || published.getTime() < since) continue;
    out.push({ title: cleanTitle(rawTitle, press), link, press, published });
  }
  return out;
}

// ── 모아서 저장하기 ──────────────────────────────────────────

/** 모든 주제의 검색어를 돌면서 새 기사만 저장합니다. 저장된 개수를 돌려줘요. */
export async function fetchNews(): Promise<{ added: number; failed: string[] }> {
  const jobs: { topic: NewsTopic; query: string }[] = [];
  for (const [topic, cfg] of Object.entries(NEWS_TOPICS)) {
    for (const query of cfg.queries) jobs.push({ topic: topic as NewsTopic, query });
  }

  const results = await Promise.all(
    jobs.map(async (job) => {
      try {
        return { ...job, items: await searchGoogleNews(job.query), error: null as string | null };
      } catch (e) {
        return { ...job, items: [], error: e instanceof Error ? e.message : String(e) };
      }
    }),
  );

  const insert = db.prepare(
    `INSERT OR IGNORE INTO news_items (title, title_key, link, press, topic, keyword, published_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );

  // 이미 저장해 둔 최근 기사 제목 (같은 사건인지 견주어 보려고 미리 꺼내 둡니다)
  const since = new Date(Date.now() - DAYS_BACK * 24 * 60 * 60 * 1000).toISOString();
  const known = queryAll<{ title: string; topic: string }>(
    "SELECT title, topic FROM news_items WHERE published_at > ?",
    since,
  ).map((r) => ({ topic: r.topic, words: titleWords(r.title) }));

  let added = 0;
  const failed: string[] = [];
  const perQuery = new Map<string, number>();

  // 최신 기사부터 담되, 검색어 하나당 PER_QUERY 건까지만
  const all = results
    .flatMap((r) => (r.error ? [] : r.items.map((item) => ({ ...item, topic: r.topic, query: r.query }))))
    .sort((a, b) => b.published.getTime() - a.published.getTime());
  for (const r of results) if (r.error) failed.push(r.query);

  for (const item of all) {
    const words = titleWords(item.title);
    // 같은 주제 안에서 비슷한 제목이 이미 있으면 건너뜀
    if (known.some((k) => k.topic === item.topic && overlap(words, k.words) >= SAME_STORY)) continue;

    const used = perQuery.get(item.query) ?? 0;
    if (used >= PER_QUERY) continue;

    const res = insert.run(
      item.title,
      titleKey(item.title),
      item.link,
      item.press,
      item.topic,
      item.query,
      item.published.toISOString(),
    );
    if (res.changes > 0) {
      added += 1;
      perQuery.set(item.query, used + 1);
      known.push({ topic: item.topic, words });
    }
  }

  setState("news_fetched_at", new Date().toISOString());
  return { added, failed };
}

// ── 월요일 아침 10시 자동 수집 ───────────────────────────────

function getState(key: string): string | null {
  return queryOne<{ value: string }>("SELECT value FROM app_state WHERE key = ?", key)?.value ?? null;
}

function setState(key: string, value: string): void {
  db.prepare(
    "INSERT INTO app_state (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
  ).run(key, value);
}

/** 이번 주 월요일 10시(이미 지났다면)를 돌려줍니다. 아직 안 지났으면 지난주 월요일 10시. */
function lastMonday10(now = new Date()): Date {
  const d = new Date(now);
  d.setHours(10, 0, 0, 0);
  const daysSinceMonday = (d.getDay() + 6) % 7; // 월=0
  d.setDate(d.getDate() - daysSinceMonday);
  if (d > now) d.setDate(d.getDate() - 7);
  return d;
}

/**
 * 화면을 열 때마다 불러서, 이번 주 월요일 10시 이후로 아직 안 모았으면 모읍니다.
 * (따로 예약 프로그램을 깔지 않아도 되도록 이렇게 했어요)
 */
export async function ensureWeeklyNews(): Promise<void> {
  const last = getState("news_fetched_at");
  const due = lastMonday10();
  if (last && new Date(last) >= due) return;

  // 여러 화면이 동시에 열려도 한 번만 모으도록, 모으기 전에 먼저 시각을 적어둡니다.
  setState("news_fetched_at", new Date().toISOString());
  try {
    await fetchNews();
  } catch {
    // 인터넷이 잠깐 안 되는 경우 — 다음에 다시 시도하도록 기록을 되돌립니다.
    if (last) setState("news_fetched_at", last);
    else db.prepare("DELETE FROM app_state WHERE key = 'news_fetched_at'").run();
  }
}

export function lastFetchedAt(): string | null {
  return getState("news_fetched_at");
}

// ── 화면에서 쓰는 조회·변경 ──────────────────────────────────

export function listNews(includeRead: boolean): NewsItem[] {
  const where = includeRead ? "status <> 'hidden'" : "status = 'new'";
  return queryAll<NewsItem>(
    `SELECT id, title, link, press, topic, keyword, published_at, status, idea_id
       FROM news_items
      WHERE ${where}
      ORDER BY published_at DESC
      LIMIT 120`,
  );
}

/** 탭에 띄울 "아직 안 본 소식" 개수 */
export function countNewNews(): number {
  return queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM news_items WHERE status = 'new'")?.n ?? 0;
}

export function hideNews(id: number): void {
  db.prepare("UPDATE news_items SET status = 'hidden' WHERE id = ?").run(id);
}

export function markNewsRead(id: number): void {
  db.prepare("UPDATE news_items SET status = 'read' WHERE id = ? AND status = 'new'").run(id);
}

export function markAllNewsRead(): void {
  db.prepare("UPDATE news_items SET status = 'read' WHERE status = 'new'").run();
}

export function linkNewsToIdea(newsId: number, ideaId: number): void {
  db.prepare("UPDATE news_items SET idea_id = ?, status = 'read' WHERE id = ?").run(ideaId, newsId);
}

// ── 한눈에 보는 통계 ─────────────────────────────────────────

export type NewsStats = {
  total: number; // 지금 목록에 있는 소식 수 (아래 목록 합과 같아요)
  byTopic: Record<string, number>; // 주제별 개수
  thisWeek: number; // 그중 최근 7일에 나온 기사
  lastWeek: number; // 그 앞 7일에 나온 기사 (늘었는지 줄었는지 비교용)
  sentToIdeas: number; // 소재로 보낸 개수
  topKeywords: { keyword: string; n: number }[]; // 많이 걸린 검색어 3개
};

export function newsStats(): NewsStats {
  const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000).toISOString();
  const week = daysAgo(7);
  const twoWeeks = daysAgo(14);
  const alive = "status <> 'hidden'";

  const count = (sql: string, ...p: (string | number)[]) =>
    queryOne<{ n: number }>(sql, ...p)?.n ?? 0;

  return {
    total: count(`SELECT COUNT(*) AS n FROM news_items WHERE ${alive}`),
    byTopic: Object.fromEntries(
      queryAll<{ topic: string; n: number }>(
        `SELECT topic, COUNT(*) AS n FROM news_items WHERE ${alive} GROUP BY topic`,
      ).map((r) => [r.topic, r.n]),
    ),
    thisWeek: count(`SELECT COUNT(*) AS n FROM news_items WHERE ${alive} AND published_at >= ?`, week),
    lastWeek: count(
      `SELECT COUNT(*) AS n FROM news_items WHERE ${alive} AND published_at >= ? AND published_at < ?`,
      twoWeeks,
      week,
    ),
    sentToIdeas: count("SELECT COUNT(*) AS n FROM news_items WHERE idea_id IS NOT NULL"),
    topKeywords: queryAll<{ keyword: string; n: number }>(
      `SELECT keyword, COUNT(*) AS n FROM news_items
        WHERE ${alive} GROUP BY keyword ORDER BY n DESC, keyword LIMIT 3`,
    ),
  };
}

export function getNews(id: number): NewsItem | undefined {
  return queryOne<NewsItem>(
    `SELECT id, title, link, press, topic, keyword, published_at, status, idea_id
       FROM news_items WHERE id = ?`,
    id,
  );
}
