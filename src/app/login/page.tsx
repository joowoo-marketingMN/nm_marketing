import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import Character from "@/components/Character";
import Logo from "@/components/Logo";
import { loginAction } from "../actions";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getCurrentUser()) redirect("/");
  const { error } = await searchParams;

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f5f7fb] px-4">
      <form
        action={loginAction}
        className="w-full max-w-sm rounded-3xl border border-gray-100 bg-white p-8 shadow-[0_8px_30px_rgba(15,23,42,0.08)]"
      >
        <div className="mb-2 flex justify-center">
          <Character name="hello" size={140} />
        </div>
        <div className="mb-2 flex justify-center">
          <Logo size="lg" />
        </div>
        <p className="mb-6 text-center text-sm text-gray-500">아이디와 비밀번호로 로그인하세요.</p>

        <label className="mb-1 block text-sm font-medium" htmlFor="username">아이디</label>
        <input
          id="username"
          name="username"
          autoComplete="username"
          required
          className="mb-4 w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900"
        />

        <label className="mb-1 block text-sm font-medium" htmlFor="password">비밀번호</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="mb-4 w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900"
        />

        {error && (
          <p className="mb-4 text-sm text-red-600">아이디 또는 비밀번호가 맞지 않습니다.</p>
        )}

        <button className="w-full rounded-md bg-gray-900 py-2 text-sm font-medium text-white hover:bg-gray-700">
          로그인
        </button>
      </form>
    </div>
  );
}
