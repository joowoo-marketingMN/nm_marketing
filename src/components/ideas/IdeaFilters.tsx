"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { IDEA_SOURCES } from "@/lib/content-options";
import type { ServiceItem } from "./types";

// 서비스·출처 필터와 검색. 고르면 주소(URL)가 바뀌고 화면이 다시 그려집니다.
export default function IdeaFilters({ services }: { services: ServiceItem[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  function change(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.push(`${pathname}?${next.toString()}`);
  }

  const select = "rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm";

  return (
    <div className="flex flex-wrap gap-2">
      <select value={params.get("service") ?? ""} onChange={(e) => change("service", e.target.value)} className={select}>
        <option value="">서비스 전체</option>
        {services.map((s) => (
          <option key={s.id} value={s.id}>{s.name}</option>
        ))}
      </select>
      <select value={params.get("source") ?? ""} onChange={(e) => change("source", e.target.value)} className={select}>
        <option value="">출처 전체</option>
        {Object.entries(IDEA_SOURCES).map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          change("q", String(new FormData(e.currentTarget).get("q") ?? "").trim());
        }}
      >
        <input
          name="q"
          defaultValue={params.get("q") ?? ""}
          placeholder="🔍 검색 후 Enter"
          className="w-44 rounded-md border border-gray-300 px-3 py-1.5 text-sm outline-none focus:border-gray-900"
        />
      </form>
    </div>
  );
}
