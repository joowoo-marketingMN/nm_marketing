"use server";

// 회의록 화면에서 버튼을 누를 때 서버에서 실행되는 기능들
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { listServices } from "@/lib/contents";
import { createIdea } from "@/lib/ideas";
import * as meetings from "@/lib/meetings";
import { MeetingConflict } from "@/lib/meetings";
import { todayStr } from "@/lib/dates";

function cleanId(v: unknown) {
  const id = Number(v);
  if (!Number.isInteger(id) || id <= 0) throw new Error("잘못된 요청입니다.");
  return id;
}

function readForm(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim().slice(0, 200);
  if (!title) throw new Error("제목을 입력해 주세요.");
  const date = String(formData.get("meeting_date") ?? "").trim();
  const serviceId = Number(formData.get("service_id"));
  return {
    title,
    meeting_date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : todayStr(),
    attendees: String(formData.get("attendees") ?? "").trim().slice(0, 200),
    body: String(formData.get("body") ?? "").slice(0, 50000),
    service_id: listServices().some((s) => s.id === serviceId) ? serviceId : null,
  };
}

// [새 회의록] — 빈 회의록을 만들고 바로 그 화면으로 보냅니다.
export async function newMeeting() {
  const user = await requireUser();
  const id = meetings.createMeeting(
    { title: "", meeting_date: todayStr(), attendees: user.name, body: "", service_id: null },
    user.id,
  );
  revalidatePath("/meetings");
  redirect(`/meetings/${id}?edit=1`);
}

// 화면에 그대로 보여줄 결과. (오류를 던지면 실제 프로그램에서는 내용이 가려져서,
//  무엇이 잘못됐는지 알려주려고 결과 값으로 돌려줍니다.)
type Result = { ok: true } | { ok: false; message: string };

// 회의록 [저장]
export async function saveMeeting(formData: FormData): Promise<Result> {
  const user = await requireUser();
  const id = cleanId(formData.get("id"));
  const base = String(formData.get("base_updated_at") ?? "");
  try {
    meetings.updateMeeting(id, readForm(formData), user.id, base);
  } catch (e) {
    if (e instanceof MeetingConflict) {
      return {
        ok: false,
        message: `${e.who}님이 먼저 저장했어요.\n새로고침(F5)해서 바뀐 내용을 본 뒤 다시 고쳐주세요.`,
      };
    }
    return { ok: false, message: e instanceof Error ? e.message : "저장하지 못했어요." };
  }
  revalidatePath("/meetings");
  revalidatePath(`/meetings/${id}`);
  return { ok: true };
}

export async function deleteMeeting(id: number) {
  await requireUser();
  meetings.softDeleteMeeting(cleanId(id));
  revalidatePath("/meetings");
  redirect("/meetings");
}

// 회의록의 한 줄을 콘텐츠 소재로 보냅니다.
export async function lineToIdea(meetingId: number, line: string): Promise<Result> {
  const user = await requireUser();
  const id = cleanId(meetingId);
  const title = line.trim().replace(/^[-*•·\s]+/, "").slice(0, 200);
  if (!title) return { ok: false, message: "빈 줄은 소재로 보낼 수 없어요." };

  const m = meetings.getMeeting(id);
  if (!m) return { ok: false, message: "회의록을 찾을 수 없습니다." };

  createIdea(
    {
      title,
      body: `회의록에서 가져옴 — ${m.title || "제목 없는 회의록"} (${m.meeting_date})`,
      service_id: m.service_id,
      format: "cardnews",
      source: "own",
      ref_url: "",
      status: "candidate",
    },
    user.id,
    id,
  );
  revalidatePath(`/meetings/${id}`);
  revalidatePath("/ideas");
  return { ok: true };
}
