"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/app/actions";
import Logo from "./Logo";

// 왼쪽 메뉴 목록. 메뉴를 추가·변경할 때는 여기만 고치면 됩니다.
const menus = [
  { href: "/", label: "대시보드", icon: "📊" },
  { href: "/calendar", label: "발행 캘린더", icon: "📅" },
  { href: "/tasks", label: "업무 관리", icon: "✅" },
  { href: "/ideas", label: "콘텐츠 소재", icon: "💡" },
  { href: "/meetings", label: "회의록", icon: "📝" },
  { href: "/assets", label: "자료실", icon: "🗂" },
  { href: "/settings", label: "설정", icon: "⚙" },
];

export default function Sidebar({
  userName,
  userColor,
}: {
  userName: string;
  userColor: string;
}) {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 flex h-screen w-56 shrink-0 flex-col border-r border-gray-100 bg-white px-4 py-6">
      <Link href="/" className="mb-8 px-1">
        <Logo />
      </Link>

      <nav className="flex flex-col gap-1">
        {menus.map((menu) => {
          const active = menu.href === "/" ? pathname === "/" : pathname.startsWith(menu.href);
          return (
            <Link
              key={menu.href}
              href={menu.href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                active ? "bg-blue-50 font-semibold text-blue-600" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
              }`}
            >
              <span className={active ? "" : "opacity-70 grayscale"}>{menu.icon}</span>
              {menu.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex items-center gap-2.5 rounded-xl bg-gray-50 px-3 py-2.5">
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
          style={{ background: userColor }}
        >
          {userName.slice(0, 1)}
        </span>
        <span className="flex-1 truncate text-sm font-medium text-gray-700">{userName}</span>
        <form action={logoutAction}>
          <button title="로그아웃" className="text-xs text-gray-400 hover:text-gray-700">
            로그아웃
          </button>
        </form>
      </div>
    </aside>
  );
}
