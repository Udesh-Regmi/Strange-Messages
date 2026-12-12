"use client";

import Link from "next/link";
import { ArrowRight, Gift } from "lucide-react";

import { DownloadWishImageButton } from "@/components/wish/DownloadWishImageButton";
import { WishExperience, StaticWishContent } from "@/components/wish/WishExperience";
import { ErrorBoundary } from "@/components/site/ErrorBoundary";
import { LoveButton } from "@/components/wish-love/LoveButton";
import { BookmarkButton } from "@/components/saved/BookmarkButton";
import { ReportDialog } from "@/components/safety/ReportDialog";
import { getCelebrationPresetById } from "@/lib/celebration";
import { copy } from "@/config/copy";
import { routes } from "@/config/site";
import { formatWishDate } from "@/lib/wish";
import type { PublicWishView as PublicWish } from "@/types/wish";

/**
 * Public view (/wishes/[publicId]): the shared WishExperience reveal, but the
 * greeting shows only the occasion label — never names or relationship.
 */
export function PublicWishView({ wish }: { wish: PublicWish & { lovedByMe?: boolean } }) {
  const preset = getCelebrationPresetById(wish.celebrationPresetId);
  const cover = wish.imageUrls?.[0];
  const paragraphs = wish.description.split(/\n\s*\n/).filter(Boolean);
  const list = paragraphs.length > 0 ? paragraphs : [wish.description];

  const greeting = (
    <div className="space-y-2">
      {wish.occassionLabel ? (
        <span className="inline-flex rounded-full bg-surface-muted px-3 py-1 text-caption font-semibold text-foreground">
          {wish.occassionLabel}
        </span>
      ) : null}
      <h1 className="font-display text-h2 text-foreground">{copy.publicWish.title}</h1>
      <p className="text-caption text-muted-foreground">{formatWishDate(wish.createdAt)}</p>
    </div>
  );

  const photo = cover ? { src: cover, alt: "A shared wish photo" } : undefined;

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <Link
          href={routes.feed}
          className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-foreground shadow-card transition-colors hover:bg-surface-muted"
        >
          <Gift className="size-3.5" aria-hidden />
          {copy.publicWish.moreWishes}
        </Link>

        <div className="mt-6">
          <ErrorBoundary
            label="wish-experience-public"
            fallback={
              <div className="rounded-lg border border-border bg-card p-6 shadow-card sm:p-9">
                <StaticWishContent greeting={greeting} paragraphs={list} photo={photo} />
              </div>
            }
          >
            <WishExperience
              preset={preset}
              seed={wish.publicId}
              paragraphs={list}
              greeting={greeting}
              photo={photo}
                onSettled={() => void fetch("/api/wish-reveals", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ audience: "public" }) }).catch(() => undefined)}
              actions={
                <>
                  <LoveButton
                    wishIdentifier={wish.publicId}
                    initialLoved={wish.lovedByMe ?? false}
                    initialCount={wish.lovesCount ?? 0}
                  />
                  <BookmarkButton targetType="wish" targetId={wish.publicId} />
                  <ReportDialog targetType="wish" targetId={wish.publicId} />
                  <DownloadWishImageButton wish={wish} path={`/wishes/${wish.publicId}`} />
                </>
              }
            />
          </ErrorBoundary>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-small text-muted-foreground">
            {copy.love.lovesCount(wish.lovesCount ?? 0)}
          </p>
          <Link
            href={routes.wishCreate}
            className="link-draw inline-flex items-center gap-1.5 text-small font-medium text-primary"
          >
            Send a wish of your own
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>
      </div>
    </div>
  );
}
