import Image from "next/image";

// wiseMate 로고 + 이름 (사이드바, 로그인 화면에서 사용)
export default function Logo({ size = "sm" }: { size?: "sm" | "lg" }) {
  const big = size === "lg";
  return (
    <span className="flex items-center gap-2.5">
      <Image
        src="/brand/logo.png"
        alt="wiseMate 로고"
        width={big ? 48 : 36}
        height={big ? 48 : 36}
        className={big ? "rounded-2xl" : "rounded-xl"}
      />
      <span className="flex flex-col leading-tight">
        <span className={`font-extrabold tracking-tight text-gray-900 ${big ? "text-2xl" : "text-base"}`}>wiseMate</span>
        <span className={`font-medium text-gray-400 ${big ? "text-sm" : "text-[11px]"}`}>Marketing Workspace</span>
      </span>
    </span>
  );
}
