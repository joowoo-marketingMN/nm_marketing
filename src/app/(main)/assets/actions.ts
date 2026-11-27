"use server";

// 자료실에서 버튼을 누를 때 서버에서 실행되는 기능들
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import * as assets from "@/lib/assets";
import { ASSET_TYPES, type AssetType } from "@/lib/content-options";
import { listServices } from "@/lib/contents";

const refresh = () => revalidatePath("/assets");

function cleanId(v: unknown) {
  const id = Number(v);
  if (!Number.isInteger(id) || id <= 0) throw new Error("잘못된 요청입니다.");
  return id;
}

// 자료 추가·수정 창의 [저장]
export async function saveAsset(formData: FormData) {
  const user = await requireUser();
  const title = String(formData.get("title") ?? "").trim().slice(0, 200);
  const url = String(formData.get("url") ?? "").trim().slice(0, 1000);
  if (!title) throw new Error("제목을 입력해 주세요.");
  if (!/^https?:\/\//.test(url)) throw new Error("링크는 https:// 로 시작해야 해요.");

  const type = String(formData.get("type") ?? "");
  const serviceId = Number(formData.get("service_id"));
  const year = Number(formData.get("year"));

  const data = {
    title,
    url,
    type: (type in ASSET_TYPES ? type : "etc") as AssetType,
    service_id: listServices().some((s) => s.id === serviceId) ? serviceId : null,
    year: Number.isInteger(year) && year >= 2000 && year <= 2100 ? year : null,
    memo: String(formData.get("memo") ?? "").slice(0, 2000),
    starred: formData.get("starred") ? 1 : 0,
  };

  const rawId = formData.get("id");
  if (rawId) assets.updateAsset(cleanId(rawId), data);
  else assets.createAsset(data, user.id);
  refresh();
}

export async function toggleStar(id: number, starred: boolean) {
  await requireUser();
  assets.setStarred(cleanId(id), starred);
  refresh();
}

export async function deleteAsset(id: number) {
  await requireUser();
  assets.softDeleteAsset(cleanId(id));
  refresh();
}
