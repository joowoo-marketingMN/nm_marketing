"use server";

// 발행 캘린더에서 버튼을 누를 때 서버에서 실행되는 기능들
import { revalidatePath } from "next/cache";
import { listUsers, requireUser } from "@/lib/auth";
import { CHANNELS, CONTENT_STATUSES, FORMATS } from "@/lib/content-options";
import type { Channel, ContentStatus, Format } from "@/lib/content-options";
import * as contents from "@/lib/contents";

const refresh = () => {
  revalidatePath("/calendar");
  revalidatePath("/tasks");
  revalidatePath("/");
};

const pick = <T extends string>(v: unknown, options: Record<string, string>, fallback: T): T =>
  typeof v === "string" && v in options ? (v as T) : fallback;

function cleanId(v: unknown) {
  const id = Number(v);
  if (!Number.isInteger(id) || id <= 0) throw new Error("잘못된 요청입니다.");
  return id;
}

// 콘텐츠 상세 창의 [저장] (id가 없으면 새로 만들기)
export async function saveContent(formData: FormData) {
  const user = await requireUser();
  const title = String(formData.get("title") ?? "").trim().slice(0, 200);
  if (!title) throw new Error("제목을 입력해 주세요.");

  const serviceId = Number(formData.get("service_id"));
  const ownerId = Number(formData.get("owner_id"));
  const date = String(formData.get("publish_date") ?? "");
  const url = String(formData.get("url") ?? "").trim().slice(0, 500);

  const data = {
    title,
    service_id: contents.listServices().some((s) => s.id === serviceId) ? serviceId : null,
    channel: pick<Channel>(formData.get("channel"), CHANNELS, "instagram"),
    format: pick<Format>(formData.get("format"), FORMATS, "cardnews"),
    owner_id: listUsers().some((u) => u.id === ownerId) ? ownerId : null,
    publish_date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null,
    status: pick<ContentStatus>(formData.get("status"), CONTENT_STATUSES, "planning"),
    url: /^https?:\/\//.test(url) ? url : "",
    memo: String(formData.get("memo") ?? "").slice(0, 5000),
  };

  const rawId = formData.get("id");
  if (rawId) contents.updateContent(cleanId(rawId), data);
  else contents.createContent(data, user.id);
  refresh();
}

export async function deleteContent(id: number) {
  await requireUser();
  contents.softDeleteContent(cleanId(id));
  refresh();
}

// 상세 창의 [업무 추가]
export async function addContentTask(contentId: number, title: string) {
  const user = await requireUser();
  const clean = title.trim().slice(0, 200);
  if (!clean) return;
  contents.addTaskForContent(cleanId(contentId), clean, user.id);
  refresh();
}
