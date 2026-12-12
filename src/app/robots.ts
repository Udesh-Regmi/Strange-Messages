import type { MetadataRoute } from "next";

import { isProductionEnv } from "@/config/seo";
import { siteConfig } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  const base = siteConfig.url.replace(/\/$/, "");
  if (!isProductionEnv()) {
    return {
      rules: { userAgent: "*", disallow: "/" },
      sitemap: `${base}/sitemap.xml`,
    };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/admin/",
        "/dashboard",
        "/settings",
        "/wish/",
        "/connections",
        "/nearby",
        "/inbox",
        "/notifications",
        "/saved",
        "/onboarding",
        "/vibe-card",
        "/sign-in",
        "/sign-up",
        "/verify",
      ],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
