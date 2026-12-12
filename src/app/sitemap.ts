import type { MetadataRoute } from "next";

import { connectToDatabase } from "@/lib/database";
import { routes, siteConfig } from "@/config/site";
import { ThreadModel } from "@/modules/threads/threads.model";
import { VibeCardModel } from "@/modules/vibe-card/vibe-card.model";
import Wish from "@/modules/wishes/wish.model";

export const dynamic = "force-dynamic";

const SITEMAP_LIMIT = 1000;

/**
 * Sitemap: static public pages + community wishes + public threads +
 * opted-in public profiles, each with lastModified.
 * Private/unlisted wishes and share ids never appear here.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url.replace(/\/$/, "");
  const staticEntries: MetadataRoute.Sitemap = [
    { url: `${base}${routes.home}`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}${routes.feed}`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}${routes.threadList}`, changeFrequency: "daily", priority: 0.7 },
    { url: `${base}${routes.safety}`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}${routes.help}`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}${routes.support}`, changeFrequency: "monthly", priority: 0.4 },
  ];

  try {
    await connectToDatabase();

    const dueFilter = {
      $or: [
        { scheduledFor: { $exists: false } },
        { scheduledFor: null },
        { scheduledFor: { $lte: new Date() } },
      ],
    };

    const [wishes, threads, profiles] = await Promise.all([
      Wish.find({
        visibility: "community",
        isHiddenByReports: { $ne: true },
        publicId: { $exists: true, $ne: null },
        ...dueFilter,
      })
        .select("publicId updatedAt createdAt")
        .sort({ createdAt: -1 })
        .limit(SITEMAP_LIMIT)
        .lean<{ publicId: string; updatedAt?: Date; createdAt?: Date }[]>(),
      ThreadModel.find({ isHiddenByReports: { $ne: true } })
        .select("_id updatedAt")
        .sort({ lastActivityAt: -1 })
        .limit(SITEMAP_LIMIT)
        .lean<{ _id: unknown; updatedAt?: Date }[]>(),
      VibeCardModel.find({
        visibility: "public",
        $or: [{ moderationStatus: "approved" }, { moderationStatus: { $exists: false } }],
      })
        .select("username updatedAt")
        .sort({ updatedAt: -1 })
        .limit(SITEMAP_LIMIT)
        .lean<{ username: string; updatedAt?: Date }[]>(),
    ]);

    return [
      ...staticEntries,
      ...wishes.map((wish) => ({
        url: `${base}${routes.publicWish(wish.publicId)}`,
        lastModified: wish.updatedAt ?? wish.createdAt ?? new Date(),
        changeFrequency: "monthly" as const,
        priority: 0.6,
      })),
      ...threads.map((thread) => ({
        url: `${base}${routes.thread(String(thread._id))}`,
        lastModified: thread.updatedAt ?? new Date(),
        changeFrequency: "weekly" as const,
        priority: 0.5,
      })),
      ...profiles.map((profile) => ({
        url: `${base}${routes.vibeProfile(profile.username)}`,
        lastModified: profile.updatedAt ?? new Date(),
        changeFrequency: "monthly" as const,
        priority: 0.5,
      })),
    ];
  } catch {
    return staticEntries;
  }
}
