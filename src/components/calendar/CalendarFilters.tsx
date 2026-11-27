"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CHANNELS } from "@/lib/content-options";
import type { Member, ServiceItem } from "./types";

// 서비스·채널·담당자 필터. 고르면 주소(URL)가 바뀌고 화면이 다시 그려집니다.
export default function CalendarFilters({
  services,
  members,
}: {
  services: ServiceItem[];
  members: Member[];
}) {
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
      <select value={params.get("channel") ?? ""} onChange={(e) => change("channel", e.target.value)} className={select}>
        <option value="">채널 전체</option>
        {Object.entries(CHANNELS).map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
      <select value={params.get("owner") ?? ""} onChange={(e) => change("owner", e.target.value)} className={select}>
        <option value="">담당자 전체</option>
        {members.map((m) => (
          <option key={m.id} value={m.id}>{m.name}</option>
        ))}
      </select>
    </div>
  );
}
