import type { AssetType } from "@/lib/content-options";

// 화면(브라우저)에서 쓰는 자료 데이터 모양
export type AssetItem = {
  id: number;
  title: string;
  url: string;
  type: AssetType;
  service_id: number | null;
  year: number | null;
  memo: string;
  starred: number;
};

export type ServiceItem = { id: number; name: string; color: string };

// 구글 드라이브 링크인지 확인 (아이콘 표시용)
export function isGoogleLink(url: string) {
  try {
    const host = new URL(url).hostname;
    return host === "drive.google.com" || host === "docs.google.com";
  } catch {
    return false;
  }
}
