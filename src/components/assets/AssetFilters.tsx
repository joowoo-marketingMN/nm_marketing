"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ASSET_TYPES } from "@/lib/content-options";
import type { ServiceItem } from "./types";

// 서비스·유형·연도 필터와 검색. 고르면 주소(URL)가 바뀌고 화면이 다시 그려집니다.
export default function AssetFilters({ services, years }: { services: ServiceItem[]; years: number[] }) {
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
      <select value={params.get("type") ?? ""} onChange={(e) => change("type", e.target.value)} className={select}>
        <option value="">유형 전체</option>
        {Object.entries(ASSET_TYPES).map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
      <select value={params.get("year") ?? ""} onChange={(e) => change("year", e.target.value)} className={select}>
        <option value="">연도 전체</option>
        {years.map((y) => (
          <option key={y} value={y}>{y}</option>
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
