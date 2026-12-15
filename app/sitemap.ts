import type { MetadataRoute } from "next";
import { getRecords } from "@/lib/records";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://record-archive.example";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const records = await getRecords();
  return [
    { url: siteUrl, lastModified: new Date(), changeFrequency: "weekly", priority: 1 },
    ...["archive", "projects", "about", "links"].map((path) => ({
      url: `${siteUrl}/${path}`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.6,
    })),
    ...records.map((record) => ({
      url: `${siteUrl}/article/${record.slug}`,
      lastModified: new Date(`${record.date}T00:00:00Z`),
      changeFrequency: "yearly" as const,
      priority: 0.7,
    })),
  ];
}
