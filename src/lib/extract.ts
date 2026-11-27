import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { FORMATS } from "./content-options";

// AI가 돌려줄 결과 모양 (이 모양 그대로 받도록 AI에게 강제합니다)
const ResultSchema = z.object({
  ideas: z.array(
    z.object({
      title: z.string(), // 콘텐츠 소재 제목
      body: z.string(), // 핵심 메시지·구성 아이디어 (2~3문장)
      service: z.string(), // 관련 서비스 이름
      format: z.enum(Object.keys(FORMATS) as [keyof typeof FORMATS, ...(keyof typeof FORMATS)[]]),
      evidence: z.string(), // 근거가 된 일일보고 내용 (고객사명·개인정보 제외)
    }),
  ),
});

export type ExtractedIdea = z.infer<typeof ResultSchema>["ideas"][number];

export function hasApiKey() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

// 영업 일일보고 → 마케팅 소재 후보 (원문은 어디에도 저장하지 않습니다)
export async function extractIdeasFromReport(report: string, serviceNames: string[]): Promise<ExtractedIdea[]> {
  const client = new Anthropic(); // .env.local 의 ANTHROPIC_API_KEY 를 사용

  const system = `당신은 IT B2B 메시징 솔루션 기업의 마케팅 기획자입니다.
영업대표의 일일보고를 읽고, 인스타그램·홈페이지에 올릴 정보성 마케팅 콘텐츠 소재를 뽑아 주세요.

회사 서비스: ${serviceNames.join(", ")}

규칙
- 고객 문의, 반복되는 요구사항, 신규 기능 반응, 도입·활용 사례처럼 콘텐츠로 만들 가치가 있는 내용만 고르세요.
- 고객사명, 사람 이름, 연락처, 계약 금액 등 개인·영업 기밀 정보는 절대 쓰지 마세요. "한 금융사 고객"처럼 일반화하세요.
- title은 콘텐츠 제목처럼 짧게(30자 이내), body는 핵심 메시지와 구성 아이디어를 2~3문장으로 쓰세요.
- service는 위 서비스 이름 중 하나를 그대로 쓰고, 해당이 없으면 "기타"라고 쓰세요.
- format은 cardnews(카드뉴스), reels(릴스), image(단일 이미지), article(홈페이지 글), etc(기타) 중 가장 어울리는 것을 고르세요.
- evidence에는 근거가 된 보고 내용을 한 문장으로 요약하세요(고객사명 제외).
- 소재는 최대 6개까지. 쓸 만한 내용이 없으면 빈 목록을 돌려주세요.
- 모든 내용은 한국어로 쓰세요.`;

  const response = await client.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 8000,
    output_config: { effort: "low", format: zodOutputFormat(ResultSchema) },
    system,
    messages: [{ role: "user", content: `<daily_report>\n${report}\n</daily_report>` }],
  });

  if (response.stop_reason === "refusal") throw new Error("AI가 이 내용을 처리하지 못했어요.");
  return response.parsed_output?.ideas ?? [];
}
