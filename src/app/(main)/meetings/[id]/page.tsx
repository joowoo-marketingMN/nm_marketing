import Link from "next/link";
import { notFound } from "next/navigation";
import MeetingEditor from "@/components/meetings/MeetingEditor";
import { requireUser } from "@/lib/auth";
import { listServices } from "@/lib/contents";
import { getMeeting, sentIdeaTitles } from "@/lib/meetings";

export default async function MeetingPage({ params, searchParams }: PageProps<"/meetings/[id]">) {
  await requireUser();
  const { id } = await params;
  const sp = await searchParams;

  const meeting = getMeeting(Number(id));
  if (!meeting) notFound();

  return (
    <>
      <Link href="/meetings" className="mb-4 inline-block text-sm text-gray-400 hover:text-gray-700">
        ← 회의록 목록
      </Link>

      <MeetingEditor
        meeting={meeting}
        services={listServices()}
        sentTitles={sentIdeaTitles(meeting.id)}
        startEditing={(Array.isArray(sp.edit) ? sp.edit[0] : sp.edit) === "1"}
      />
    </>
  );
}
