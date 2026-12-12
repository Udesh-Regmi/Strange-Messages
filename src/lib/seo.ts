import type { Metadata } from "next";

import { isProductionEnv, pageSeo, seoConfig } from "@/config/seo";

export type BuildMetadataInput = {
  /** Core title; root template appends " | <site name>". Omit for the default. */
  title?: string;
  description?: string;
  /** Canonical path (starts with "/"). */
  path?: string;
  /** Per-page entry key from config/seo pageSeo. */
  page?: keyof typeof pageSeo;
  index?: boolean;
  type?: "website" | "article" | "profile";
  /** Pass null for no OG image (private surfaces). */
  image?: string | null;
  keywords?: string[];
};

/**
 * The one metadata builder. Every page/layout calls this — no page writes
 * metadata by hand. Non-production forces noindex on everything.
 */
export function buildMetadata(input: BuildMetadataInput = {}): Metadata {
  const entry = input.page ? pageSeo[input.page] : undefined;
  const title = input.title ?? entry?.title;
  const description = input.description ?? entry?.description ?? seoConfig.defaultDescription;
  const index = isProductionEnv() ? (input.index ?? entry?.index ?? true) : false;
  const canonical = `${seoConfig.baseUrl}${input.path ?? "/"}`;
  const image = input.image === undefined ? seoConfig.defaultOgImage : input.image;

  return {
    ...(title ? { title } : {}),
    description,
    keywords: [...(input.keywords ?? entry?.keywords ?? seoConfig.keywords)],
    alternates: { canonical },
    robots: index
      ? { index: true, follow: true }
      : { index: false, follow: false },
    openGraph: {
      type: input.type ?? "website",
      url: canonical,
      siteName: seoConfig.siteName,
      title: title ? `${title} | ${seoConfig.siteName}` : seoConfig.defaultTitle,
      description,
      images: image ? [{ url: image, alt: seoConfig.siteName }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: title ? `${title} | ${seoConfig.siteName}` : seoConfig.defaultTitle,
      description,
      images: image ? [image] : undefined,
      ...(seoConfig.twitterHandle ? { site: seoConfig.twitterHandle } : {}),
      ...(seoConfig.creatorHandle ? { creator: seoConfig.creatorHandle } : {}),
    },
  };
}

/** Root layout metadata: base, template, defaults, verification. */
export function rootMetadata(siteName: string = seoConfig.siteName): Metadata {
  const base = buildMetadata({ page: "home", path: "/" });
  return {
    metadataBase: new URL(seoConfig.baseUrl),
    title: {
      default: `${siteName}: anonymous messages and wishes`,
      template: `%s | ${siteName}`,
    },
    description: seoConfig.defaultDescription,
    keywords: [...seoConfig.keywords],
    authors: [{ name: seoConfig.siteName }],
    alternates: { canonical: `${seoConfig.baseUrl}/` },
    robots: isProductionEnv()
      ? { index: true, follow: true }
      : { index: false, follow: false },
    openGraph: {
      ...(base.openGraph as object),
      siteName,
    },
    twitter: base.twitter,
    verification: {
      ...(seoConfig.verification.google ? { google: seoConfig.verification.google } : {}),
      ...(seoConfig.verification.yandex ? { yandex: seoConfig.verification.yandex } : {}),
      ...(seoConfig.verification.bing ? { other: { "msvalidate.01": seoConfig.verification.bing } } : {}),
    },
  };
}

/** Trim text to `max` chars at a word boundary (for meta snippets). */
export function snippet(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}
