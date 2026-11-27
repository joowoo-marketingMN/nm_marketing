import type { NextConfig } from "next";

// 사내에서 2명이 쓰는 도구라, 미리 렌더링(cacheComponents) 같은 성능 최적화 기능은 끄고
// 매번 최신 데이터를 그대로 보여주는 단순한 방식을 사용합니다.
const nextConfig: NextConfig = {
  // 다른 PC에 통째로 옮겨도 돌아가도록, 꼭 필요한 파일만 모은 묶음을 함께 만듭니다.
  // (.next/standalone — "wiseMate 꾸러미 만들기"가 이걸 가져다 씁니다)
  output: "standalone",

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
