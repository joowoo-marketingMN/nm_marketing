"use client";

import { useState, useTransition } from "react";
import { toggleStar } from "@/app/(main)/assets/actions";
import { ASSET_TYPES } from "@/lib/content-options";
import AssetDialog from "./AssetDialog";
import { isGoogleLink, type AssetItem, type ServiceItem } from "./types";

// 링크 아이콘: 구글 드라이브면 드라이브 표시, 아니면 🔗
function LinkIcon({ url }: { url: string }) {
  return isGoogleLink(url) ? (
    <span className="rounded bg-green-50 px-1 text-[10px] font-bold text-green-700" title="구글 드라이브">
      Drive
    </span>
  ) : (
    <span title="링크">🔗</span>
  );
}

// 자료 목록(⭐ 자주 쓰는 자료 + 표) + 추가·수정 창
export default function AssetList({
  assets,
  starred,
  services,
  thisYear,
  emptyText,
}: {
  assets: AssetItem[];
  starred: AssetItem[];
  services: ServiceItem[];
  thisYear: number;
  emptyText: string;
}) {
  const [editing, setEditing] = useState<AssetItem | "new" | null>(null);
  const [, startTransition] = useTransition();
  const serviceOf = (id: number | null) => services.find((s) => s.id === id);

  const openLink = (a: AssetItem) => (
    <a
      href={a.url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 break-keep font-medium hover:text-blue-600 hover:underline"
    >
      <LinkIcon url={a.url} />
      {a.title}
    </a>
  );

  return (
    <>
      <div className="mb-4 flex justify-end">
        <button
          onClick={() => setEditing("new")}
          className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700"
        >
          + 자료 추가
        </button>
      </div>

      {starred.length > 0 && (
        <section className="mb-5 rounded-xl border border-amber-200 bg-amber-50/50 p-4">
          <h2 className="mb-2 text-sm font-bold">⭐ 자주 쓰는 자료</h2>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {starred.map((a) => (
              <li key={a.id}>{openLink(a)}</li>
            ))}
          </ul>
        </section>
      )}

      <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-[0_1px_4px_rgba(15,23,42,0.08)]">
        <table className="w-full min-w-[520px] text-sm">
          <thead className="bg-gray-50 text-left text-xs text-gray-500">
            <tr>
              <th className="w-8 px-3 py-2" />
              <th className="px-3 py-2 font-medium">제목</th>
              <th className="px-3 py-2 font-medium">유형</th>
              <th className="px-3 py-2 font-medium">서비스</th>
              <th className="px-3 py-2 font-medium">연도</th>
              <th className="w-12 px-3 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {assets.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-gray-400">{emptyText}</td>
              </tr>
            )}
            {assets.map((a) => {
              const service = serviceOf(a.service_id);
              return (
                <tr key={a.id} className="hover:bg-gray-50">
                  <td className="px-3 py-2.5 text-center">
                    <button
                      onClick={() => startTransition(() => toggleStar(a.id, !a.starred))}
                      title={a.starred ? "자주 쓰는 자료에서 빼기" : "자주 쓰는 자료로 고정"}
                      className={a.starred ? "text-amber-500" : "text-gray-300 hover:text-amber-400"}
                    >
                      {a.starred ? "★" : "☆"}
                    </button>
                  </td>
                  <td className="px-3 py-2.5">
                    {openLink(a)}
                    {a.memo && <p className="mt-0.5 line-clamp-1 text-xs text-gray-400">{a.memo}</p>}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-gray-600">{ASSET_TYPES[a.type]}</td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: service?.color }} />
                      {service?.name}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-gray-600">{a.year}</td>
                  <td className="px-3 py-2.5 text-center">
                    <button onClick={() => setEditing(a)} title="수정" className="text-gray-400 hover:text-gray-900">
                      ✏
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {editing && (
        <AssetDialog
          key={editing === "new" ? "new" : editing.id}
          asset={editing === "new" ? null : editing}
          services={services}
          thisYear={thisYear}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
