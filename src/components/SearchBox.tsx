// 상단 통합 검색창. Enter를 누르면 검색 결과 화면으로 이동합니다.
export default function SearchBox({ defaultValue = "" }: { defaultValue?: string }) {
  return (
    <form action="/search" className="relative w-full max-w-xs">
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-gray-400">🔍</span>
      <input
        name="q"
        defaultValue={defaultValue}
        placeholder="업무·콘텐츠·소재·자료 검색"
        className="w-full rounded-full border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-400"
      />
    </form>
  );
}
