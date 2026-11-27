"use server";

// 일일보고 → 소재 뽑기 화면의 서버 기능
import Anthropic from "@anthropic-ai/sdk";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { FORMATS, type Format } from "@/lib/content-options";
import { listServices } from "@/lib/contents";
import { extractIdeasFromReport, hasApiKey, type ExtractedIdea } from "@/lib/extract";
import { createIdea } from "@/lib/ideas";

export type ExtractResult = { ok: true; ideas: ExtractedIdea[] } | { ok: false; message: string };

// [소재 뽑기]: AI에게 보내 후보를 받아옵니다. 원문은 저장하지 않아요.
export async function extractAction(report: string): Promise<ExtractResult> {
  await requireUser();
  const text = report.trim().slice(0, 20000);
  if (!text) return { ok: false, message: "일일보고 내용을 붙여넣어 주세요." };
  if (!hasApiKey()) return { ok: false, message: "AI 연결 키(ANTHROPIC_API_KEY)가 아직 설정되지 않았어요." };

  try {
    const services = listServices().map((s) => s.name);
    const ideas = await extractIdeasFromReport(text, services);
    return { ok: true, ideas };
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) return { ok: false, message: "AI 연결 키가 올바르지 않아요. 키를 다시 확인해 주세요." };
    if (error instanceof Anthropic.RateLimitError) return { ok: false, message: "요청이 많아요. 잠시 후 다시 시도해 주세요." };
    if (error instanceof Anthropic.APIConnectionError) return { ok: false, message: "AI 서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요." };
    if (error instanceof Anthropic.APIError) return { ok: false, message: `AI 요청 중 문제가 생겼어요. (${error.status})` };
    return { ok: false, message: error instanceof Error ? error.message : "알 수 없는 문제가 생겼어요." };
  }
}

// [선택한 소재 저장]: 체크한 후보를 콘텐츠 소재(출처: 영업 정보, 상태: 후보)로 저장
export async function saveExtractedAction(items: ExtractedIdea[]) {
  const user = await requireUser();
  const services = listServices();
  for (const item of items.slice(0, 20)) {
    const title = String(item.title ?? "").trim().slice(0, 200);
    if (!title) continue;
    const service = services.find((s) => s.name === item.service) ?? services.find((s) => s.name === "기타");
    const body = [String(item.body ?? "").trim(), item.evidence ? `근거: ${String(item.evidence).trim()}` : ""]
      .filter(Boolean)
      .join("\n\n")
      .slice(0, 5000);
    createIdea(
      {
        title,
        body,
        service_id: service?.id ?? null,
        format: (item.format in FORMATS ? item.format : "etc") as Format,
        source: "sales",
        ref_url: "",
        status: "candidate",
      },
      user.id,
    );
  }
  revalidatePath("/ideas");
  revalidatePath("/");
}
