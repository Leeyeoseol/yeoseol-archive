import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";

export const metadata: Metadata = { title: "Links", description: "바깥에서 만나는 기록" };

const links = [
  { title: "GitHub", detail: "코드와 실험", href: "https://github.com/Leeyeoseol" },
  { title: "Velog", detail: "개발 노트", href: "https://velog.io/@seollyu/posts" },
  { title: "Email", detail: "편하게 연락하기", href: "mailto:iyeoseol096@gmail.com" },
];

export default function LinksPage() {
  return (
    <section className="simple-page">
      <p className="eyebrow">ELSEWHERE</p>
      <h1>Links<span className="heading-period">.</span></h1>
      <p className="simple-lead">다른 곳에 남긴 것들.</p>
      <div className="simple-list">
        {links.map((link) => <a href={link.href} key={link.title} target={link.href.startsWith("http") ? "_blank" : undefined} rel={link.href.startsWith("http") ? "noreferrer" : undefined}><span>{link.detail}</span><strong>{link.title}</strong><ArrowUpRight size={16} /></a>)}
      </div>
    </section>
  );
}
