import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function Footer() {
  return (
    <footer className="site-footer">
      <span>© 2026 Lee Yeoseol</span>
      <nav aria-label="소셜 링크">
        <a href="https://github.com/Leeyeoseol" target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={12} /></a>
        <a href="https://velog.io/@seollyu/posts" target="_blank" rel="noreferrer">Velog <ArrowUpRight size={12} /></a>
        <a href="mailto:iyeoseol096@gmail.com">Email <ArrowUpRight size={12} /></a>
      </nav>
      <Link href="/admin" className="admin-link">Admin</Link>
    </footer>
  );
}
