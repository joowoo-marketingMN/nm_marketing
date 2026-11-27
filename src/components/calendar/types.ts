import type { Channel, ContentStatus, Format } from "@/lib/content-options";

// 화면(브라우저)에서 쓰는 콘텐츠 데이터 모양
export type ContentItem = {
  id: number;
  title: string;
  service_id: number | null;
  channel: Channel;
  format: Format;
  owner_id: number | null;
  publish_date: string | null;
  status: ContentStatus;
  url: string;
  memo: string;
};

export type ServiceItem = { id: number; name: string; color: string };
export type Member = { id: number; name: string; color: string };
export type LinkedTaskItem = {
  id: number;
  content_id: number;
  title: string;
  status: "todo" | "doing" | "done";
  assignee_id: number | null;
};
