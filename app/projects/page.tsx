import type { Metadata } from "next";
import Link from "next/link";
import { getRecords } from "@/lib/records";

export const metadata: Metadata = { title: "Projects", description: "기록으로 남긴 프로젝트 모음" };
export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const projects = (await getRecords()).filter((record) => record.category === "Project");
  return (
    <section className="simple-page">
      <p className="eyebrow">SELECTED WORK IN PROGRESS</p>
      <h1>Projects<span className="heading-period">.</span></h1>
      <p className="simple-lead">만드는 중인 것과, 만들며 배운 것들.</p>
      <div className="simple-list">
        {projects.map((record) => <Link key={record.slug} href={`/article/${record.slug}`}><span>{record.date.slice(0, 7).replace("-", ".")}</span><strong>{record.title}</strong><span>↗</span></Link>)}
      </div>
    </section>
  );
}
