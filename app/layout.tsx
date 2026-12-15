import type { Metadata } from "next";
import "highlight.js/styles/github-dark.css";
import "./globals.css";
import { Sidebar } from "@/components/sidebar";
import { ThemeProvider } from "@/components/theme-provider";
import { Footer } from "@/components/footer";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://record-archive.example";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Record Archive — 기록하는 개발자",
    template: "%s — Record Archive",
  },
  description: "공부한 것, 만든 것, 그리고 그 과정에서 배운 것을 기록합니다.",
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "Record Archive",
    title: "Record Archive — 기록하는 개발자",
    description: "공부한 것, 만든 것, 그리고 그 과정에서 배운 것을 기록합니다.",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <Sidebar />
          <div className="page-shell">
            <main>{children}</main>
            <Footer />
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
