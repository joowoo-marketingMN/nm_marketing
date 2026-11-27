import type { NextConfig } from "next";

// 사내에서 2명이 쓰는 도구라, 미리 렌더링(cacheComponents) 같은 성능 최적화 기능은 끄고
// 매번 최신 데이터를 그대로 보여주는 단순한 방식을 사용합니다.
const nextConfig: NextConfig = {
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
