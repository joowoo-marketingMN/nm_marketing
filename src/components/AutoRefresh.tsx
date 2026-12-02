"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// 화면을 열어둔 채로도 최신 내용을 가져오게 합니다.
// 두 사람이 동시에 쓸 때 상대가 고친 내용이 F5 없이 보이도록 하는 용도예요.
//
//  - 정해진 시간마다 한 번 (기본 60초)
//  - 다른 창에 갔다가 돌아오면 바로 한 번
//  - 창이 뒤에 숨어 있을 때는 쉽니다 (쓸데없이 불러오지 않게)
//
// 화면에 보이는 것은 없습니다.
export default function AutoRefresh({ seconds = 60 }: { seconds?: number }) {
  const router = useRouter();

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const timer = setInterval(refresh, seconds * 1000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [router, seconds]);

  return null;
}
