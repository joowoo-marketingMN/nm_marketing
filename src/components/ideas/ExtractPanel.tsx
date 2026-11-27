"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { extractAction, saveExtractedAction } from "@/app/(main)/ideas/extract/actions";
import { FORMATS } from "@/lib/content-options";
import type { ExtractedIdea } from "@/lib/extract";

type ServiceItem = { id: number; name: string; color: string };
type Candidate = ExtractedIdea & { checked: boolean };

// 일일보고 붙여넣기 → AI 소재 후보 → 체크해서 저장
export default function ExtractPanel({ services }: { services: ServiceItem[] }) {
  const [report, setReport] = useState("");
  const [candidates, setCandidates] = useState<Candidate[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [savedCount, setSavedCount] = useState<number | null>(null);
  const [extracting, startExtract] = useTransition();
  const [saving, startSave] = useTransition();

  const colorOf = (name: string) => services.find((s) => s.name === name)?.color ?? "#94a3b8";
  const selected = candidates?.filter((c) => c.checked) ?? [];

  function extract() {
    setMessage(null);
    setSavedCount(null);
    startExtract(async () => {
      const result = await extractAction(report);
      if (!result.ok) {
        setMessage(result.message);
        return;
      }
      setCandidates(result.ideas.map((idea) => ({ ...idea, checked: true })));
      if (result.ideas.length === 0) setMessage("이 보고에서는 마케팅 소재로 쓸 만한 내용을 찾지 못했어요.");
    });
  }

  function save() {
    startSave(async () => {
      await saveExtractedAction(
        selected.map((c) => ({ title: c.title, body: c.body, service: c.service, format: c.format, evidence: c.evidence })),
      );
      setSavedCount(selected.length);
      setCandidates(null);
      setReport("");
    });
  }

  const update = (i: number, patch: Partial<Candidate>) =>
    setCandidates((list) => list?.map((c, n) => (n === i ? { ...c, ...patch } : c)) ?? null);

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      {/* 왼쪽: 일일보고 붙여넣기 */}
      <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-[0_1px_4px_rgba(15,23,42,0.08)]">
        <h2 className="mb-1 text-base font-bold">① 일일보고 붙여넣기</h2>
        <p className="mb-4 text-xs text-gray-400">
          여러 명의 보고를 한 번에 붙여넣어도 돼요. <b className="text-gray-600">원문은 저장되지 않고</b>, 뽑힌 소재만 저장돼요.
        </p>
        <textarea
          value={report}
          onChange={(e) => setReport(e.target.value)}
          rows={14}
          placeholder={"예) 오늘 ○○사 미팅 — 알림톡 단가 문의가 또 들어옴. 문자 대비 얼마나 저렴한지 비교 자료 요청…"}
          className="w-full resize-y rounded-2xl border border-gray-200 bg-gray-50/50 p-4 text-sm outline-none focus:border-blue-400 focus:bg-white"
        />
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs text-gray-400">{report.length.toLocaleString()} / 20,000자</span>
          <button
            onClick={extract}
            disabled={extracting || !report.trim()}
            className="rounded-full bg-blue-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-40"
          >
            {extracting ? "AI가 읽는 중… (10~30초)" : "✨ 소재 뽑기"}
          </button>
        </div>
      </section>

      {/* 오른쪽: 결과 */}
      <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-[0_1px_4px_rgba(15,23,42,0.08)]">
        <h2 className="mb-1 text-base font-bold">② 소재 후보 고르기</h2>
        <p className="mb-4 text-xs text-gray-400">쓸 만한 것만 체크하고, 제목은 바로 고칠 수 있어요.</p>

        {message && <p className="mb-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{message}</p>}

        {savedCount !== null && (
          <div className="mb-4 rounded-2xl bg-green-50 px-4 py-3 text-sm text-green-800">
            소재 {savedCount}개를 저장했어요.{" "}
            <Link href="/ideas" className="font-semibold underline">
              콘텐츠 소재에서 보기
            </Link>
          </div>
        )}

        {!candidates || candidates.length === 0 ? (
          <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-gray-200 text-sm text-gray-400">
            {extracting ? "소재를 찾고 있어요…" : "왼쪽에 일일보고를 넣고 [소재 뽑기]를 눌러주세요."}
          </div>
        ) : (
          <>
            <ul className="space-y-3">
              {candidates.map((c, i) => {
                const color = colorOf(c.service);
                return (
                  <li
                    key={i}
                    className={`rounded-2xl border p-4 transition ${c.checked ? "border-blue-200 bg-blue-50/30" : "border-gray-100 opacity-60"}`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={c.checked}
                        onChange={(e) => update(i, { checked: e.target.checked })}
                        className="mt-1.5 h-4 w-4 accent-blue-500"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="mb-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="rounded-full px-2 py-0.5 font-semibold" style={{ background: color + "1f", color }}>
                            {c.service}
                          </span>
                          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-600">{FORMATS[c.format]}</span>
                        </div>
                        <input
                          value={c.title}
                          onChange={(e) => update(i, { title: e.target.value })}
                          className="w-full rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-sm font-semibold outline-none hover:border-gray-200 focus:border-blue-300 focus:bg-white"
                        />
                        <p className="mt-1 px-1 text-xs leading-relaxed text-gray-600">{c.body}</p>
                        <p className="mt-2 px-1 text-[11px] text-gray-400">근거: {c.evidence}</p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs text-gray-400">
                {selected.length}개 선택 · 저장하면 출처 &quot;영업 정보&quot;, 상태 &quot;후보&quot;로 들어가요
              </span>
              <button
                onClick={save}
                disabled={saving || selected.length === 0}
                className="rounded-full bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-700 disabled:opacity-40"
              >
                {saving ? "저장 중…" : "선택한 소재 저장"}
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
