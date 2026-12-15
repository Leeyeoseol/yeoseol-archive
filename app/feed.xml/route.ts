import { getRecords } from "@/lib/records";
import { siteUrl } from "@/lib/site-path";

export const dynamic = "force-dynamic";

const xmlEscape = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export async function GET() {
  const records = await getRecords();
  const items = records.map((record) => `
    <item>
      <title>${xmlEscape(record.title)}</title>
      <link>${siteUrl}/article/${encodeURIComponent(record.slug)}/</link>
      <guid>${siteUrl}/article/${encodeURIComponent(record.slug)}/</guid>
      <pubDate>${new Date(`${record.date}T00:00:00Z`).toUTCString()}</pubDate>
      <description>${xmlEscape(record.excerpt)}</description>
      <category>${xmlEscape(record.category)}</category>
      <content:encoded><![CDATA[${record.content.replace(/\]\]>/g, "]]]]><![CDATA[>")}]]></content:encoded>
    </item>`).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
      <channel><title>Record Archive — 기록하는 개발자</title><link>${siteUrl}</link>
      <description>공부한 것, 만든 것, 그리고 그 과정에서 배운 것을 기록합니다.</description>
      <language>ko</language><lastBuildDate>${new Date().toUTCString()}</lastBuildDate>${items}
      </channel></rss>`, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
