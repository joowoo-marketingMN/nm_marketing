"use client";

import { useTransition } from "react";
import { deleteAsset, saveAsset } from "@/app/(main)/assets/actions";
import { ASSET_TYPES } from "@/lib/content-options";
import type { AssetItem, ServiceItem } from "./types";

// 자료 추가·수정 창 (asset이 없으면 새 자료)
export default function AssetDialog({
  asset,
  services,
  thisYear,
  onClose,
}: {
  asset: AssetItem | null;
  services: ServiceItem[];
  thisYear: number;
  onClose: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const field = "w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900";
  const label = "mb-1 block text-xs font-medium text-gray-500";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4" onClick={onClose}>
      <form
        onClick={(e) => e.stopPropagation()}
        action={(fd) =>
          startTransition(async () => {
            await saveAsset(fd);
            onClose();
          })
        }
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 border border-gray-100 shadow-[0_8px_30px_rgba(15,23,42,0.12)]"
      >
        <h2 className="mb-4 text-base font-bold">{asset ? "자료 수정" : "새 자료"}</h2>
        {asset && <input type="hidden" name="id" value={asset.id} />}

        <label className={label}>제목</label>
        <input name="title" defaultValue={asset?.title} required autoFocus className={`${field} mb-4`} />

        <label className={label}>구글 드라이브 링크</label>
        <input
          name="url"
          type="url"
          defaultValue={asset?.url}
          required
          placeholder="https://drive.google.com/..."
          className={field}
        />
        <p className="mb-4 mt-1 text-xs text-gray-400">드라이브에서 파일·폴더를 우클릭 → [공유] → [링크 복사]로 주소를 가져오세요.</p>

        <div className="mb-4 grid grid-cols-3 gap-3">
          <div>
            <label className={label}>유형</label>
            <select name="type" defaultValue={asset?.type ?? "intro"} className={field}>
              {Object.entries(ASSET_TYPES).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={label}>서비스</label>
            <select name="service_id" defaultValue={asset?.service_id ?? services[0]?.id} className={field}>
              {services.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={label}>연도</label>
            <input name="year" type="number" min={2000} max={2100} defaultValue={asset?.year ?? thisYear} className={field} />
          </div>
        </div>

        <label className={label}>메모 (선택)</label>
        <textarea name="memo" defaultValue={asset?.memo} rows={2} className={`${field} mb-3`} />

        <label className="mb-5 flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" name="starred" defaultChecked={Boolean(asset?.starred)} className="h-4 w-4 accent-amber-500" />
          ⭐ 자주 쓰는 자료로 맨 위에 고정
        </label>

        <div className="flex items-center justify-between">
          {asset ? (
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                if (!confirm("이 자료를 목록에서 삭제할까요? (드라이브 파일은 그대로 남아요)")) return;
                startTransition(async () => {
                  await deleteAsset(asset.id);
                  onClose();
                });
              }}
              className="text-sm text-red-500 hover:text-red-700"
            >
              삭제
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="rounded-md px-4 py-2 text-sm text-gray-600 hover:bg-gray-100">
              취소
            </button>
            <button disabled={pending} className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-50">
              {pending ? "저장 중…" : "저장"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
