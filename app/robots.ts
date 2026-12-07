import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/** /robots.txt：すべてのクローラーにサイト全体を公開し、sitemap の場所を伝える */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
