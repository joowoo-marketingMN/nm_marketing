import Sidebar from "@/components/Sidebar";
import { requireUser } from "@/lib/auth";

// 로그인한 사람만 볼 수 있는 화면들의 공통 틀 (왼쪽 메뉴 + 본문)
export default async function MainLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="flex min-h-screen bg-[#f5f7fb]">
      <Sidebar userName={user.name} userColor={user.color} />
      <main className="min-w-0 flex-1 px-8 py-7">{children}</main>
    </div>
  );
}
