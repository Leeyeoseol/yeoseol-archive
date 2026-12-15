"use client";

import Link from "next/link";
import Image from "next/image";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { motion } from "framer-motion";
import { Image as ImageIcon } from "lucide-react";
import { categories, formatDate } from "@/lib/record-types";
import type { ArchiveRecord } from "@/lib/record-types";
import { withBasePath } from "@/lib/site-path";

const featuredTags = ["Frontend", "Design", "Flutter", "React", "Project", "Study", "Award"];

function ArchiveContent({
  records,
  latestSlug,
  initialTag,
}: {
  records: ArchiveRecord[];
  latestSlug: string;
  initialTag: string;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [tag, setTag] = useState(initialTag);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return records.filter((record) => {
      const matchesCategory = category === "All" || record.category === category;
      const matchesTag = !tag || record.tags.some((item) => item.toLowerCase() === tag.toLowerCase());
      const haystack = [
        record.title,
        record.excerpt,
        record.content,
        record.category,
        record.role ?? "",
        record.period ?? "",
        record.overview ?? "",
        record.developmentProcess ?? "",
        record.result ?? "",
        ...record.techStack,
        ...record.tags,
        ...record.links.map((link) => link.title),
      ].join(" ").toLowerCase();
      return matchesCategory && matchesTag && (!term || haystack.includes(term));
    });
  }, [category, query, records, tag]);

  const grouped = filtered.reduce<Record<string, ArchiveRecord[]>>((groups, record) => {
    const year = record.date.slice(0, 4);
    (groups[year] ??= []).push(record);
    return groups;
  }, {});

  return (
    <section className="archive-section" id="archive" aria-labelledby="archive-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">A GROWING COLLECTION</p>
          <h2 id="archive-title">Archive</h2>
        </div>
        <span className="record-count">{filtered.length} records</span>
      </div>
      <div className="archive-tools">
        <label className="search-field">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            placeholder="기록 검색"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="제목, 내용, 태그, 카테고리 검색"
          />
          {query && <button type="button" aria-label="검색어 지우기" onClick={() => setQuery("")}><X size={15} /></button>}
        </label>
        <div className="filter-row" aria-label="카테고리 필터">
          {["All", ...categories].map((item) => (
            <button
              type="button"
              key={item}
              className={`filter-chip${category === item ? " selected" : ""}`}
              onClick={() => setCategory(item)}
              aria-pressed={category === item}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="filter-row tag-filter-row" aria-label="주요 태그 필터">
          {featuredTags.map((item) => (
            <button
              type="button"
              key={item}
              className={`tag-filter${tag.toLowerCase() === item.toLowerCase() ? " selected" : ""}`}
              onClick={() => { setTag(tag.toLowerCase() === item.toLowerCase() ? "" : item); setCategory("All"); }}
              aria-pressed={tag.toLowerCase() === item.toLowerCase()}
            >
              #{item}
            </button>
          ))}
        </div>
        {tag && (
          <button type="button" className="active-tag" onClick={() => setTag("")}>
            #{tag}<X size={13} aria-hidden="true" /><span className="sr-only"> 태그 필터 지우기</span>
          </button>
        )}
      </div>
      {Object.keys(grouped).length ? (
        <div className="timeline">
          {Object.entries(grouped).sort(([a], [b]) => b.localeCompare(a)).map(([year, yearRecords]) => (
            <div className="year-group" id={`year-${year}`} key={year}>
              <h3 className="year-label">{year}</h3>
              <div className="year-records">
                {yearRecords.map((record, index) => (
                  <motion.article
                    className="record-row"
                    key={record.slug}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, delay: Math.min(index * 0.035, 0.18) }}
                  >
                    <time dateTime={record.date} className="record-date">{record.date.slice(5).replace("-", ".")}</time>
                    <div className="record-main has-thumbnail">
                      {record.thumbnail ? (
                        <Image
                          className="record-thumbnail"
                          src={withBasePath(record.thumbnail)}
                          alt=""
                          width={144}
                          height={96}
                          unoptimized
                        />
                      ) : <span className="record-thumbnail-placeholder" aria-hidden="true"><ImageIcon size={15} /></span>}
                      <div className="record-main-copy">
                        <Link href={`/article/${record.slug}`} className="record-title">
                          {record.title}
                          {record.slug === latestSlug && <span className="new-pill">NEW</span>}
                        </Link>
                        <p className="record-excerpt">{record.excerpt}</p>
                        <div className="record-meta">
                          <span className="category-label">{record.category}</span>
                          {record.tags.map((item) => (
                            <button
                              type="button"
                              className="tag-link"
                              key={item}
                              onClick={() => { setTag(item); setCategory("All"); }}
                              aria-label={`${item} 태그 기록만 보기`}
                            >
                              #{item}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                    <span className="row-full-date">{formatDate(record.date)}</span>
                  </motion.article>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <p>조건에 맞는 기록이 없습니다.</p>
          <button type="button" onClick={() => { setQuery(""); setCategory("All"); setTag(""); }}>필터 초기화</button>
        </div>
      )}
    </section>
  );
}

export function ArchiveView({
  records,
  latestSlug,
}: {
  records: ArchiveRecord[];
  latestSlug: string;
}) {
  const searchParams = useSearchParams();
  return (
    <ArchiveContent
      key={searchParams.toString()}
      records={records}
      latestSlug={latestSlug}
      initialTag={searchParams.get("tag") ?? ""}
    />
  );
}
