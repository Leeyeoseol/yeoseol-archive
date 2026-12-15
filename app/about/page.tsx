import type { Metadata } from "next";

export const metadata: Metadata = { title: "About", description: "이여설 — 필요한 곳을 채우는 개발자" };

export default function AboutPage() {
  return (
    <section className="simple-page about-page">
      <p className="eyebrow">A NOTE ABOUT THIS SPACE</p>
      <h1>기록의 이유<span className="heading-period">.</span></h1>
      <p className="simple-lead">필요한 곳을 채우는 개발자, 이여설입니다.</p>
      <div className="about-copy">
        <p>혼자서는 끝까지 완성하고, 팀에서는 부족한 부분을 찾아 채우는 개발자를 지향합니다.</p>
        <p>화면 설계부터 구현까지 경험하며 디자인과 개발 사이를 연결하고, 사용자가 오래 기억하는 화면을 만드는 것을 목표로 합니다.</p>
        <p>이 아카이브에는 완성된 결과뿐 아니라 작은 시도와 질문, 실패와 해결 과정도 함께 기록합니다.</p>
        <p className="muted">이여설 · Frontend Developer · UI Developer</p>
      </div>
    </section>
  );
}
