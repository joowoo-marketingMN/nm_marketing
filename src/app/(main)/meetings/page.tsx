import Link from "next/link";
import Character from "@/components/Character";
import PageHeader from "@/components/PageHeader";
import { requireUser } from "@/lib/auth";
import { listServices } from "@/lib/contents";
import { koreanDate } from "@/lib/dates";
import { listMeetings } from "@/lib/meetings";
import { newMeeting } from "./actions";

export default async function MeetingsPage({ searchParams }: PageProps<"/meetings">) {
  await requireUser();
  const params = await searchParams;
  const q = (Array.isArray(params.q) ? params.q[0] : params.q ?? "").trim().slice(0, 100);

  const services = listServices();
  const rows = listMeetings(q);

  return (
    <>
      <PageHeader
        title="📝 회의록"
        description="회의하면서 적고, 나온 아이디어는 바로 콘텐츠 소재로 보내세요. 두 사람이 함께 고칠 수 있어요."
      />

      <div className="mb-4 flex items-center gap-2">
        <form className="flex-1">
          <input
            name="q"
            defaultValue={q}
            placeholder="제목·내용·참석자에서 찾기"
            className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-gray-900"
          />
        </form>
        <form action={newMeeting}>
          <button className="shrink-0 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700">
            + 새 회의록
          </button>
        </form>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-gray-100 bg-white py-14 text-center shadow-[0_1px_4px_rgba(15,23,42,0.08)]">
          <Character name="calendar" size={96} className="mx-auto mb-4" />
          <p className="text-sm text-gray-500 break-keep">
            {q ? "찾는 회의록이 없어요." : "아직 회의록이 없어요. [+ 새 회의록]으로 시작해 보세요."}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {rows.map((m) => {
            const service = services.find((s) => s.id === m.service_id);
            const preview = m.body
              .split("\n")
              .map((l) => l.replace(/^[-*•·\s]+/, "").trim())
              .filter(Boolean)
              .slice(0, 2)
              .join(" · ");
            return (
              <li key={m.id}>
                <Link
                  href={`/meetings/${m.id}`}
                  className="block rounded-xl border border-gray-100 bg-white px-5 py-4 shadow-[0_1px_4px_rgba(15,23,42,0.08)] transition-shadow hover:shadow-[0_2px_10px_rgba(15,23,42,0.12)]"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-gray-400">{koreanDate(m.meeting_date)}</span>
                    {service && (
                      <span className="flex items-center gap-1 text-xs text-gray-500">
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: service.color }} />
                        {service.name}
                      </span>
                    )}
                    {m.idea_count > 0 && (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                        💡 소재 {m.idea_count}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1 text-[15px] font-semibold break-keep">
                    {m.title || <span className="text-gray-400">제목 없는 회의록</span>}
                  </h2>
                  {preview && <p className="mt-1 truncate text-sm text-gray-500">{preview}</p>}
                  <p className="mt-2 text-xs text-gray-400">
                    {m.attendees && <>참석 {m.attendees} · </>}
                    {m.updated_by_name ?? "?"}님이 {m.updated_at.slice(5, 16).replace("-", "/")} 수정
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
