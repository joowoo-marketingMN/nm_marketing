// 마크다운(.md) 문서를 보기 좋은 HTML로 바꿉니다.
// 크롬으로 열어서 Ctrl+P → "PDF로 저장" 하면 전산팀 전달용 PDF가 됩니다.
//
// 사용법: node scripts/md-to-html.mjs "docs/전산팀 검토 자료.md" "출력.html"

import fs from "node:fs";
import path from "node:path";

const [, , inPath, outPath] = process.argv;
if (!inPath) {
  console.error('사용법: node scripts/md-to-html.mjs "문서.md" ["출력.html"]');
  process.exit(1);
}

const md = fs.readFileSync(inPath, "utf8");
const title = path.basename(inPath, ".md");

const esc = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// 한 줄 안의 꾸밈 (굵게, 코드, 링크)
function inline(s) {
  return esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
}

const lines = md.split(/\r?\n/);
const out = [];
let i = 0;

while (i < lines.length) {
  const line = lines[i];

  // 표: | a | b | 다음 줄이 |---|---|
  if (/^\s*\|/.test(line) && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1] ?? "")) {
    const cells = (row) =>
      row.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
    const head = cells(line);
    i += 2;
    const body = [];
    while (i < lines.length && /^\s*\|/.test(lines[i])) body.push(cells(lines[i++]));
    out.push("<table><thead><tr>" + head.map((c) => `<th>${inline(c)}</th>`).join("") + "</tr></thead><tbody>");
    for (const row of body) {
      out.push("<tr>" + row.map((c) => `<td>${inline(c)}</td>`).join("") + "</tr>");
    }
    out.push("</tbody></table>");
    continue;
  }

  // 제목
  const h = line.match(/^(#{1,4})\s+(.*)$/);
  if (h) {
    const level = h[1].length;
    out.push(`<h${level}>${inline(h[2])}</h${level}>`);
    i += 1;
    continue;
  }

  // 구분선
  if (/^\s*---+\s*$/.test(line)) {
    out.push("<hr>");
    i += 1;
    continue;
  }

  // 인용 (> 로 시작하는 줄 묶음)
  if (/^\s*>/.test(line)) {
    const buf = [];
    while (i < lines.length && /^\s*>/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ""));
    out.push(`<blockquote>${buf.map((b) => inline(b)).join("<br>")}</blockquote>`);
    continue;
  }

  // 목록 (- 또는 1.)
  if (/^\s*([-*]|\d+\.)\s+/.test(line)) {
    const ordered = /^\s*\d+\./.test(line);
    const buf = [];
    while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) {
      buf.push(lines[i++].replace(/^\s*([-*]|\d+\.)\s+/, ""));
      // 들여쓴 이어지는 줄 합치기
      while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*([-*]|\d+\.)\s+/.test(lines[i])) {
        buf[buf.length - 1] += " " + lines[i++].trim();
      }
    }
    const tag = ordered ? "ol" : "ul";
    out.push(`<${tag}>` + buf.map((b) => `<li>${inline(b)}</li>`).join("") + `</${tag}>`);
    continue;
  }

  // 빈 줄
  if (!line.trim()) {
    i += 1;
    continue;
  }

  // 보통 문단
  const buf = [];
  while (i < lines.length && lines[i].trim() && !/^\s*(#|\||>|---+\s*$|[-*]\s|\d+\.\s)/.test(lines[i])) {
    buf.push(lines[i++]);
  }
  out.push(`<p>${buf.map((b) => inline(b)).join("<br>")}</p>`);
}

const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<style>
  body { font-family: "Malgun Gothic", "맑은 고딕", system-ui, sans-serif;
         max-width: 860px; margin: 40px auto; padding: 0 24px;
         color: #1f2937; line-height: 1.75; word-break: keep-all; }
  h1 { font-size: 26px; border-bottom: 2px solid #1f2937; padding-bottom: 12px; margin-bottom: 24px; }
  h2 { font-size: 20px; margin-top: 36px; border-left: 4px solid #3b82f6; padding-left: 10px; }
  h3 { font-size: 16px; margin-top: 24px; color: #374151; }
  table { border-collapse: collapse; width: 100%; margin: 16px 0; font-size: 14px; }
  th, td { border: 1px solid #d1d5db; padding: 8px 12px; text-align: left; vertical-align: top; }
  th { background: #f3f4f6; font-weight: 600; }
  code { background: #f3f4f6; padding: 2px 6px; border-radius: 4px;
         font-family: Consolas, monospace; font-size: 13px; }
  blockquote { border-left: 4px solid #f59e0b; background: #fffbeb;
               margin: 16px 0; padding: 12px 16px; font-size: 14px; }
  hr { border: none; border-top: 1px solid #e5e7eb; margin: 32px 0; }
  ul, ol { padding-left: 22px; }
  li { margin: 4px 0; }
  a { color: #2563eb; }
  @media print {
    body { margin: 0; max-width: none; font-size: 11pt; }
    h2 { page-break-after: avoid; }
    table, blockquote { page-break-inside: avoid; }
  }
</style>
</head>
<body>
${out.join("\n")}
</body>
</html>
`;

const target = outPath || inPath.replace(/\.md$/, ".html");
fs.writeFileSync(target, html, "utf8");
console.log(`HTML 로 바꿨습니다: ${target}`);
console.log("크롬으로 열고 Ctrl+P → 대상을 'PDF로 저장' 하면 PDF가 됩니다.");
