import type { Format, IdeaSource, IdeaStatus } from "@/lib/content-options";

// 화면(브라우저)에서 쓰는 소재 데이터 모양
export type IdeaItem = {
  id: number;
  title: string;
  body: string;
  service_id: number | null;
  format: Format;
  source: IdeaSource;
  ref_url: string;
  status: IdeaStatus;
  content_id: number | null;
  publish_date: string | null;
  created_by: number | null;
  created_at: string;
};

export type ServiceItem = { id: number; name: string; color: string };
export type Member = { id: number; name: string; color: string };
