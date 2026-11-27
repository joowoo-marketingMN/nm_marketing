import Link from "next/link";
import ExtractPanel from "@/components/ideas/ExtractPanel";
import { requireUser } from "@/lib/auth";
import { listServices } from "@/lib/contents";
import { hasApiKey } from "@/lib/extract";

export default async function ExtractPage() {
  await requireUser();
  const ready = hasApiKey();

  return (
    <div className="mx-auto max-w-7xl">
      <header className="mb-6">
        <Link href="/ideas" className="text-xs text-gray-400 hover:text-blue-600">
          ‹ 콘텐츠 소재
        </Link>
        <h1 className="mt-1 text-2xl font-bold">✨ 일일보고에서 소재 뽑기</h1>
        <p className="mt-1 text-sm text-gray-500">영업대표님들의 일일보고를 넣으면 AI가 마케팅 콘텐츠 소재 후보를 찾아줘요.</p>
      </header>

      {!ready && (
        <div className="mb-6 rounded-3xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          <p className="mb-2 font-bold">AI 연결 준비가 필요해요</p>
          <ol className="list-inside list-decimal space-y-1 text-amber-800">
            <li>platform.claude.com 에서 API 키를 발급받아요.</li>
            <li>
              프로그램 폴더에 <code className="rounded bg-white px-1">.env.local</code> 파일을 만들고{" "}
              <code className="rounded bg-white px-1">ANTHROPIC_API_KEY=발급받은키</code> 한 줄을 넣어요.
            </li>
            <li>프로그램(서버)을 다시 켜면 [소재 뽑기]가 동작해요.</li>
          </ol>
        </div>
      )}

      <ExtractPanel services={listServices()} />
    </div>
  );
}
