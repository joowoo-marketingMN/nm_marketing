// 선택 목록 모음 (화면과 서버가 함께 사용)
// 채널·형식·유형을 추가하고 싶으면 여기에 한 줄 추가하면 됩니다.

export const CHANNELS = {
  instagram: "인스타그램",
  homepage: "홈페이지",
} as const;

export const FORMATS = {
  cardnews: "카드뉴스",
  reels: "릴스",
  image: "단일 이미지",
  article: "홈페이지 글",
  etc: "기타",
} as const;

export const CONTENT_STATUSES = {
  planning: "기획",
  making: "제작 중",
  review: "검토",
  published: "발행 완료",
} as const;

export type Channel = keyof typeof CHANNELS;
export type Format = keyof typeof FORMATS;
export type ContentStatus = keyof typeof CONTENT_STATUSES;

// 콘텐츠 소재의 출처
export const IDEA_SOURCES = {
  inquiry: "고객 문의",
  sales: "영업 정보",
  update: "서비스 업데이트",
  issue: "업계 이슈",
  own: "직접 아이디어",
} as const;

// 콘텐츠 소재의 상태 (탭 순서)
export const IDEA_STATUSES = {
  candidate: "후보",
  adopted: "채택",
  hold: "보류",
  scheduled: "캘린더 등록됨",
} as const;

export type IdeaSource = keyof typeof IDEA_SOURCES;
export type IdeaStatus = keyof typeof IDEA_STATUSES;

// 자료실 유형
export const ASSET_TYPES = {
  intro: "서비스 소개서",
  plan: "기획안",
  media: "이미지·영상",
  ad: "광고 소재",
  competitor: "경쟁사 레퍼런스",
  strategy: "전략 자료",
  etc: "기타",
} as const;

export type AssetType = keyof typeof ASSET_TYPES;

// 상태별 색 (캘린더·리스트의 작은 배지)
export const STATUS_STYLE: Record<ContentStatus, string> = {
  planning: "bg-gray-100 text-gray-600",
  making: "bg-blue-50 text-blue-700",
  review: "bg-amber-50 text-amber-700",
  published: "bg-green-50 text-green-700",
};
