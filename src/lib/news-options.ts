// 업계 소식의 주제와 검색어 (화면과 서버가 함께 사용)
// 검색어를 바꾸고 싶으면 여기만 고치면 됩니다. 구글 뉴스에서 그대로 검색해 봐요.

export const NEWS_TOPICS = {
  messaging: {
    label: "메시징·고객 알림",
    emoji: "💬",
    queries: ["알림톡", "카카오 비즈메시지", "브랜드메시지", "RCS 문자", "기업 메시징"],
  },
  edoc: {
    label: "전자문서·전자고지",
    emoji: "📄",
    queries: ["모바일 전자고지", "전자문서", "전자계약 서비스"],
  },
  ai: {
    label: "AI·마케팅 트렌드",
    emoji: "🤖",
    queries: ["AI 에이전트 마케팅", "생성형 AI 마케팅", "AI 콘텐츠 마케팅"],
  },
} as const;

export type NewsTopic = keyof typeof NEWS_TOPICS;
