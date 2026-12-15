import type { Metadata } from "next";
import { ArchiveView } from "@/components/archive-view";
import { getRecords } from "@/lib/records";

export const metadata: Metadata = {
  title: "Archive",
  description: "연도별로 모아보는 개발과 디자인 기록",
};
export const dynamic = "force-dynamic";

export default async function ArchivePage({
  searchParams,
}: {
  searchParams: Promise<{ tag?: string }>;
}) {
  const { tag = "" } = await searchParams;
  const records = await getRecords();
  return (
    <div className="archive-page">
      <header className="archive-page-heading">
        <p className="eyebrow">NOTES ALONG THE WAY · 2025—</p>
        <h1>Archive<span className="heading-period">.</span></h1>
        <p>프로젝트와 배움의 과정을 시간순으로 모았습니다.</p>
      </header>
      <ArchiveView records={records} latestSlug={records[0]?.slug ?? ""} initialTag={tag} />
    </div>
  );
}
