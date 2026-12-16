import type { Metadata } from "next";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpRight, Image as ImageIcon } from "lucide-react";
import { ArticleLikeButton } from "@/components/article-like-button";
import { ArticleShare } from "@/components/article-share";
import { getMarkdownHeadings, MarkdownContent } from "@/components/markdown-content";
import { getRecords } from "@/lib/records";
import { formatDate } from "@/lib/record-types";
import { withBasePath } from "@/lib/site-path";
import type { ArchiveRecord } from "@/lib/record-types";

type PageProps = { params: Promise<{ slug: string }> };
export const dynamic = "force-dynamic";

function canonicalizeSlug(value: string) {
  const normalized = value.normalize("NFKC");
  try {
    return decodeURIComponent(normalized).normalize("NFKC");
  } catch {
    return normalized;
  }
}

function findRecordByRouteSlug(records: ArchiveRecord[], routeSlug: string) {
  const canonicalRouteSlug = canonicalizeSlug(routeSlug);
  return records.find((record) => canonicalizeSlug(record.slug) === canonicalRouteSlug) ?? null;
}

function DetailSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="detail-section">
      <h2>{title}</h2>
      <div className="detail-section-content">{children}</div>
    </section>
  );
}

function RecordResources({ record }: { record: ArchiveRecord }) {
  return (
    <>
      {record.links.length > 0 && (
        <DetailSection title="Links">
          <div className="resource-links">
            {record.links.map((link) => (
              <a href={link.url} key={`${link.title}-${link.url}`} target="_blank" rel="noreferrer">
                {link.title}<ArrowUpRight size={13} />
              </a>
            ))}
          </div>
        </DetailSection>
      )}
      {record.gallery.length > 0 && (
        <DetailSection title="Gallery">
          <div className="record-gallery">
            {record.gallery.map((image) => (
              <figure key={`${image.src}-${image.alt}`}>
                <Image src={withBasePath(image.src)} alt={image.alt} width={1200} height={800} unoptimized />
                {image.alt && <figcaption>{image.alt}</figcaption>}
              </figure>
            ))}
          </div>
        </DetailSection>
      )}
      {record.files.length > 0 && (
        <DetailSection title={record.category === "Project" ? "Files" : "Attachments"}>
          <div className="attachment-list">
            {record.files.map((file) => (
              <a href={withBasePath(file.url)} key={`${file.name}-${file.url}`} download>
                <span><ArrowDownToLine size={15} />{file.name}</span>
                <span className="download-label">Download <ArrowUpRight size={12} /></span>
              </a>
            ))}
          </div>
        </DetailSection>
      )}
    </>
  );
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const record = findRecordByRouteSlug(await getRecords(), slug);
  if (!record) return { title: "기록을 찾을 수 없습니다" };
  return {
    title: record.title,
    description: record.excerpt,
    openGraph: {
      title: record.title,
      description: record.excerpt,
      type: "article",
      publishedTime: record.date,
      tags: record.tags,
      images: record.thumbnail ? [withBasePath(record.thumbnail)] : undefined,
    },
  };
}

export default async function ArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const records = await getRecords();
  const record = findRecordByRouteSlug(records, slug);
  console.info("[article] Supabase record lookup", {
    routeSlug: slug,
    normalizedSlug: canonicalizeSlug(slug),
    found: Boolean(record),
  });
  if (!record) notFound();
  if (!record.id) throw new Error("게시글 ID가 없어 좋아요 기능을 초기화하지 못했습니다.");

  records.sort((a, b) => b.date.localeCompare(a.date));
  const index = records.findIndex((item) => item.id === record.id);
  const newer = index > 0 ? records[index - 1] : undefined;
  const older = index >= 0 ? records[index + 1] : undefined;
  const markdownSections: { prefix: string; content: string }[] = record.category === "Project"
    ? [
        ...(record.developmentProcess ? [{ prefix: "process", content: record.developmentProcess }] : []),
        { prefix: "body", content: record.content },
        ...(record.result ? [{ prefix: "result", content: record.result }] : []),
      ]
    : [{ prefix: "body", content: record.content }];
  const tocHeadings = markdownSections.flatMap(({ prefix, content }) =>
    getMarkdownHeadings(content, prefix).filter((heading) => heading.level === 2 || heading.level === 3),
  );

  return (
    <article className="article-page">
      <Link href="/archive" className="back-link"><ArrowLeft size={15} /> 모든 기록</Link>
      <div className={`article-layout${tocHeadings.length ? "" : " no-toc"}`}>
        <aside className="article-reading-rail" aria-label="글 도구">
          <ArticleLikeButton postId={record.id} />
          <ArticleShare title={record.title} />
        </aside>
        <div className="article-main">
          <header className="article-header">
            <p className="article-category">{record.category}</p>
            <h1>{record.title}</h1>
            <div className="article-byline">
              <strong>이여설</strong>
              <span aria-hidden="true">·</span>
              <time dateTime={record.date}>{formatDate(record.date)}</time>
            </div>
            <div className="article-tags">{record.tags.map((tag) => <Link key={tag} href={`/archive?tag=${encodeURIComponent(tag)}#archive`}>{tag}</Link>)}</div>
            {record.thumbnail
              ? <Image className="article-cover" src={withBasePath(record.thumbnail)} alt={`${record.title} 대표 이미지`} width={1200} height={800} unoptimized />
              : <div className="article-cover-placeholder" role="img" aria-label="대표 이미지 없음"><ImageIcon size={20} /><span>NO COVER IMAGE</span></div>}
          </header>
          <div id="article-content">
            {record.category === "Project" && (
              <DetailSection title="프로젝트 개요">
                <p>{record.overview || record.excerpt}</p>
                {record.period && <p className="project-period">기간 <span>{record.period}</span></p>}
              </DetailSection>
            )}
            {record.category === "Project" ? (
              <>
                {record.developmentProcess && <MarkdownContent content={record.developmentProcess} idPrefix="process" />}
                <MarkdownContent content={record.content} idPrefix="body" />
              </>
            ) : <MarkdownContent content={record.content} idPrefix="body" />}
            {record.role && <DetailSection title="담당 역할"><p>{record.role}</p></DetailSection>}
            {record.techStack.length > 0 && (
              <DetailSection title="기술 스택">
                <div className="stack-list">{record.techStack.map((item) => <span key={item}>{item}</span>)}</div>
              </DetailSection>
            )}
            {record.category === "Project" && record.result && (
              <MarkdownContent content={record.result} idPrefix="result" />
            )}
            <RecordResources record={record} />
            <nav className="article-pagination" aria-label="이전 및 다음 기록">
              {older ? <Link href={`/article/${older.slug}`}><span><ArrowLeft size={14} /> 이전 기록</span><strong>{older.title}</strong></Link> : <span />}
              {newer ? <Link href={`/article/${newer.slug}`} className="next-article"><span>다음 기록 <ArrowRight size={14} /></span><strong>{newer.title}</strong></Link> : <span />}
            </nav>
          </div>
        </div>
        {tocHeadings.length > 0 && (
          <aside className="article-toc">
            <p>목차</p>
            <nav aria-label="글 목차">
              <ol>
                {tocHeadings.map((heading) => (
                  <li className={`toc-level-${heading.level}`} key={heading.id}>
                    <a href={`#${heading.id}`}>{heading.text}</a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>
        )}
      </div>
    </article>
  );
}
