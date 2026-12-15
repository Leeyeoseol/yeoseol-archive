import type { MetadataRoute } from "next";
import { siteUrl, withBasePath } from "@/lib/site-path";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: withBasePath("/admin/") },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
