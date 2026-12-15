import Link from "next/link";
import Image from "next/image";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { getRecords } from "@/lib/records";
import { formatDate } from "@/lib/record-types";
import { withBasePath } from "@/lib/site-path";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const records = (await getRecords()).sort((a, b) => b.date.localeCompare(a.date));
  const latest = records[0];

  return (
    <div className="home-page">
      <header className="topbar">
        <span className="wordmark">RECORD<span> / </span>ARCHIVE</span>
        <a href="#archive" className="topbar-link">기록 둘러보기 <ArrowDownRight size={14} /></a>
      </header>

      <section className="intro" aria-labelledby="intro-title">
        <div className="hero-layout">
          <div className="hero-copy">
            <p className="eyebrow intro-kicker">A PERSONAL ARCHIVE · 2026</p>
            <p className="hero-name">이여설 <span>LEE YEOSEOL</span></p>
            <h1 id="intro-title">기록하는<br /><span>개발자.</span></h1>
            <p className="intro-copy">공부한 것, 만든 것,<br />그리고 그 과정에서 배운 것을 기록합니다.</p>
          </div>
          <div className="hero-visual">
            <Image src={withBasePath("/images/hero-object.svg")} alt="기록과 연결을 상징하는 크롬 아카이브 오브젝트" width={620} height={620} priority />
            <span>DESIGN · BUILD · REFLECT</span>
          </div>
        </div>
        <div className="intro-bottom">
          <div className="intro-details">
            <div className="intro-roles"><span>Frontend Developer</span><span>UI Developer</span></div>
            <p>화면 설계부터 구현까지,<br />디자인과 개발 사이를 연결합니다.</p>
            <div className="intro-links">
              <a href="https://github.com/Leeyeoseol" target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={12} /></a>
              <a href="https://velog.io/@seollyu/posts" target="_blank" rel="noreferrer">Velog <ArrowUpRight size={12} /></a>
              <a href="mailto:iyeoseol096@gmail.com">Email <ArrowUpRight size={12} /></a>
            </div>
          </div>
        </div>
      </section>

      {latest && (
        <section className="latest-section" aria-labelledby="latest-title">
          <div className="latest-label"><span className="live-dot" />LATEST RECORD</div>
          <Link href={`/article/${latest.slug}`} className="latest-record">
            <div className="latest-copy">
              <span className="new-pill">NEW</span>
              <h2 id="latest-title">{latest.title}</h2>
              <p>{latest.excerpt}</p>
            </div>
            <div className="latest-date">{formatDate(latest.date)}<ArrowUpRight size={17} /></div>
          </Link>
        </section>
      )}

      <section className="archive-section home-archive-link" id="archive">
        <div className="home-archive-intro">
          <div>
            <p className="eyebrow">A GROWING COLLECTION</p>
            <h2>기록은 계속됩니다.</h2>
            <p>프로젝트와 배움의 과정을 시간순으로 모았습니다.</p>
          </div>
          <Link href="/archive" className="archive-all-link">전체 기록 보기 <ArrowUpRight size={15} /></Link>
        </div>
        <div className="home-record-preview">
          {records.slice(0, 3).map((record) => (
            <Link href={`/article/${record.slug}`} key={record.slug}>
              <time dateTime={record.date}>{record.date.slice(5).replace("-", ".")}</time>
              <strong>{record.title}</strong>
              <span>{record.category}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="personal-note" aria-labelledby="personal-title">
        <p className="eyebrow">A LITTLE ABOUT ME</p>
        <h2 id="personal-title">필요한 곳을<br /><span>채우는 개발자.</span></h2>
        <div>
          <p>혼자서는 끝까지 완성하고,<br />팀에서는 부족한 부분을 찾아 채우는 개발자를 지향합니다.</p>
          <p>화면 설계부터 구현까지 경험하며<br />사용자가 오래 기억하는 화면을 만드는 것을 목표로 합니다.</p>
        </div>
      </section>
    </div>
  );
}
