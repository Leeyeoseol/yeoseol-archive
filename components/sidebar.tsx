"use client";

import Link from "next/link";
import { useState } from "react";
import { Archive, FolderKanban, Home, Info, Link2, Menu, X } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

const links = [
  { href: "/", label: "Home", icon: Home },
  { href: "/archive", label: "Archive", icon: Archive },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/about", label: "About", icon: Info },
  { href: "/links", label: "Links", icon: Link2 },
];

export function Sidebar() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className="mobile-menu icon-button"
        onClick={() => setOpen(!open)}
        aria-label={open ? "메뉴 닫기" : "메뉴 열기"}
        aria-expanded={open}
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>
      {open && <button className="mobile-scrim" aria-label="메뉴 닫기" onClick={() => setOpen(false)} />}
      <aside className={`sidebar${open ? " sidebar-open" : ""}`} aria-label="주 메뉴">
        <Link href="/" className="sidebar-mark" aria-label="Record Archive 홈">r.</Link>
        <nav className="sidebar-nav">
          {links.map(({ href, label, icon: Icon }) => (
            <Link href={href} key={label} onClick={() => setOpen(false)} title={label}>
              <Icon size={18} strokeWidth={1.7} />
              <span>{label}</span>
            </Link>
          ))}
          <div className="sidebar-years" aria-label="Archive years">
            <span>YEARS</span>
            <Link href="/archive#year-2026" onClick={() => setOpen(false)}>2026</Link>
            <Link href="/archive#year-2025" onClick={() => setOpen(false)}>2025</Link>
          </div>
          <div className="sidebar-theme"><ThemeToggle /><span>Theme</span></div>
        </nav>
      </aside>
    </>
  );
}
