// 회의록 본문을 줄 종류별로 나눕니다. (화면과 서버가 함께 사용)
//
//   [공통 논의 사항]              → heading (큰 제목)
//   1. 고객 사례 네비게이션 구성    → sub     (중간 제목)
//   고객사례: 공개된 구축 사례      → item    (실제 내용, 점을 찍고 들여씁니다)
//
// 제목 줄에는 점도, [💡 소재로] 버튼도 붙이지 않습니다.

export type MeetingLine =
  | { kind: "blank" }
  | { kind: "heading"; text: string }
  | { kind: "sub"; text: string }
  | { kind: "item"; text: string };

// 글머리 기호(- * • ·)를 떼어냅니다.
export function stripBullet(line: string) {
  return line.replace(/^[-*•·\s]+/, "").trim();
}

export function parseMeetingLine(line: string): MeetingLine {
  const text = stripBullet(line);
  if (!text) return { kind: "blank" };
  // [대괄호]로 감싼 줄 = 큰 제목
  if (/^\[.+\]$/.test(text)) return { kind: "heading", text };
  // "1." "2)" 처럼 번호로 시작하는 줄 = 중간 제목
  if (/^\d+[.)]\s*\S/.test(text)) return { kind: "sub", text };
  return { kind: "item", text };
}

export function parseMeetingBody(body: string): MeetingLine[] {
  return body.split("\n").map(parseMeetingLine);
}

// 목록·대시보드 미리보기에 쓸 줄들 (빈 줄과 큰 제목은 빼고 순서대로)
export function previewLines(body: string, limit: number): string[] {
  return parseMeetingBody(body)
    .filter((l) => l.kind === "sub" || l.kind === "item")
    .map((l) => (l as { text: string }).text)
    .slice(0, limit);
}
