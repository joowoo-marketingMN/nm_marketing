"use server";

// 콘텐츠 소재에서 버튼을 누를 때 서버에서 실행되는 기능들
import { revalidatePath } from "next/cache";
import { listUsers, requireUser } from "@/lib/auth";
import { CHANNELS, FORMATS, IDEA_SOURCES, IDEA_STATUSES } from "@/lib/content-options";
import type { Channel, Format, IdeaSource, IdeaStatus } from "@/lib/content-options";
import { listServices } from "@/lib/contents";
import * as ideas from "@/lib/ideas";
import * as news from "@/lib/news";

const refresh = () => {
  revalidatePath("/ideas");
  revalidatePath("/calendar");
  revalidatePath("/");
};

const pick = <T extends string>(v: unknown, options: Record<string, string>, fallback: T): T =>
  typeof v === "string" && v in options ? (v as T) : fallback;

function cleanId(v: unknown) {
  const id = Number(v);
  if (!Number.isInteger(id) || id <= 0) throw new Error("잘못된 요청입니다.");
  return id;
}

// 소재 상세 창의 [저장] (id가 없으면 새로 만들기)
export async function saveIdea(formData: FormData) {
  const user = await requireUser();
  const title = String(formData.get("title") ?? "").trim().slice(0, 200);
  if (!title) throw new Error("제목을 입력해 주세요.");
  const serviceId = Number(formData.get("service_id"));
  const url = String(formData.get("ref_url") ?? "").trim().slice(0, 500);

  const data = {
    title,
    body: String(formData.get("body") ?? "").slice(0, 5000),
    service_id: listServices().some((s) => s.id === serviceId) ? serviceId : null,
    format: pick<Format>(formData.get("format"), FORMATS, "cardnews"),
    source: pick<IdeaSource>(formData.get("source"), IDEA_SOURCES, "own"),
    ref_url: /^https?:\/\//.test(url) ? url : "",
    status: pick<IdeaStatus>(formData.get("status"), IDEA_STATUSES, "candidate"),
  };

  const rawId = formData.get("id");
  if (rawId) ideas.updateIdea(cleanId(rawId), data);
  else ideas.createIdea(data, user.id);
  refresh();
}

export async function deleteIdea(id: number) {
  await requireUser();
  ideas.softDeleteIdea(cleanId(id));
  refresh();
}

// [캘린더에 등록]
export async function scheduleIdea(formData: FormData) {
  const user = await requireUser();
  const date = String(formData.get("publish_date") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("발행일을 골라 주세요.");
  const ownerId = Number(formData.get("owner_id"));
  ideas.scheduleIdea(
    cleanId(formData.get("id")),
    {
      publishDate: date,
      channel: pick<Channel>(formData.get("channel"), CHANNELS, "instagram"),
      ownerId: listUsers().some((u) => u.id === ownerId) ? ownerId : user.id,
    },
    user.id,
  );
  refresh();
}

// ── 업계 소식 탭 ─────────────────────────────────────────────

// [지금 새로 가져오기]
export async function refreshNews() {
  await requireUser();
  const { added, failed } = await news.fetchNews();
  refresh();
  return { added, failed };
}

// 기사 카드의 [소재로 보내기]
export async function newsToIdea(newsId: number) {
  const user = await requireUser();
  const id = cleanId(newsId);
  const item = news.getNews(id);
  if (!item) throw new Error("기사를 찾을 수 없어요.");
  if (item.idea_id) return;

  const ideaId = ideas.createIdea(
    {
      title: item.title.slice(0, 200),
      body: `업계 소식에서 가져옴 (${item.press} · ${item.published_at.slice(0, 10)})`,
      service_id: null,
      format: "cardnews",
      source: "issue",
      ref_url: item.link,
      status: "candidate",
    },
    user.id,
  );
  news.linkNewsToIdea(id, ideaId);
  refresh();
}

// 기사 카드의 [숨기기]
export async function hideNews(newsId: number) {
  await requireUser();
  news.hideNews(cleanId(newsId));
  refresh();
}

// 기사 제목을 눌러 원문을 열면 '읽음'으로 표시
export async function readNews(newsId: number) {
  await requireUser();
  news.markNewsRead(cleanId(newsId));
  refresh();
}

// [모두 읽음으로]
export async function readAllNews() {
  await requireUser();
  news.markAllNewsRead();
  refresh();
}
