"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { EyeOff, Gift, Images } from "lucide-react";

import { ReportDialog } from "@/components/safety/ReportDialog";
import { BookmarkButton } from "@/components/saved/BookmarkButton";
import { LoveButton } from "@/components/wish-love/LoveButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { copy } from "@/config/copy";
import { routes } from "@/config/site";
import { useSafetyActions } from "@/hooks/useSafetyActions";
import { cn } from "@/lib/utils";
import { formatWishDate, getOccasion, getWishTheme } from "@/lib/wish";
import type { AnyWishView } from "@/types/wish";

type WishPreviewProps = {
  wish: AnyWishView & { lovedByMe?: boolean };
  compact?: boolean;
  priority?: boolean;
  className?: string;
  showActions?: boolean;
  savedInitial?: boolean;
};

/**
 * One card, two audiences:
 * - public (feed/landing/saved others): ONLY the wish — message, occasion
 *   label if allowed, photo if allowed, love count. No names, no
 *   relationship, no share id anywhere (including aria labels).
 * - owner (dashboard): names/relationship + counts, links to the share page.
 */
export function WishPreviewCard({
  wish,
  compact = false,
  priority = false,
  className,
  showActions = true,
  savedInitial = false,
}: WishPreviewProps) {
  const { status } = useSession();
  const { muteTarget } = useSafetyActions();
  const [hidden, setHidden] = useState(false);

  if (hidden) return null;

  if (wish.audience === "owner") {
    return (
      <OwnerWishPreview
        wish={wish}
        compact={compact}
        priority={priority}
        className={className}
        savedInitial={savedInitial}
      />
    );
  }

  const publicWish = wish.audience === "public" ? wish : null;
  if (!publicWish) return null;

  const cover = publicWish.imageUrls?.[0];
  const imageCount = publicWish.imageUrls?.length ?? 0;
  const canAct = showActions && status === "authenticated";

  const hide = async () => {
    setHidden(true);
    const ok = await muteTarget("wish", publicWish.publicId);
    if (!ok) setHidden(false);
  };

  return (
    <div
      className={cn(
        "group card-hover relative flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-card",
        className
      )}
    >
      <Link
        href={routes.publicWish(publicWish.publicId)}
        aria-label="Open this wish"
        className="flex flex-1 flex-col"
      >
        {cover && (
          <div className={cn("relative overflow-hidden bg-surface-muted", compact ? "h-32" : "h-52")}>
            <Image
              src={cover}
              alt=""
              fill
              priority={priority}
              sizes={compact ? "320px" : "(max-width: 768px) 100vw, 33vw"}
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
              {publicWish.occassionLabel && (
                <span className="inline-flex items-center gap-1 rounded-full bg-background px-2.5 py-1 text-caption font-semibold text-foreground shadow-card">
                  {publicWish.occassionLabel}
                </span>
              )}
              {imageCount > 1 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-foreground px-2.5 py-1 text-caption font-medium text-background">
                  <Images className="size-3" aria-hidden />
                  {imageCount}
                </span>
              )}
            </div>
          </div>
        )}

        <div className={cn("flex flex-1 flex-col gap-3", compact ? "p-4" : "p-5")}>
          {!cover && (
            <div className="flex items-center justify-between gap-3">
              {publicWish.occassionLabel ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-1 text-caption font-semibold text-foreground">
                  {publicWish.occassionLabel}
                </span>
              ) : (
                <Gift className="size-4 text-muted-foreground" aria-hidden />
              )}
              <span className="shrink-0 text-caption text-muted-foreground">
                {formatWishDate(publicWish.createdAt)}
              </span>
            </div>
          )}
          <p className="line-clamp-3 text-small leading-6 text-foreground/90">
            {publicWish.description}
          </p>
          {cover && (
            <span className="text-caption text-muted-foreground">
              {formatWishDate(publicWish.createdAt)}
            </span>
          )}
        </div>
      </Link>

      <div
        className={cn(
          "flex items-center justify-between gap-2 border-t border-border text-caption text-muted-foreground",
          compact ? "mx-4 py-3" : "mx-5 py-3"
        )}
      >
        <LoveButton
          wishIdentifier={publicWish.publicId}
          initialLoved={wish.lovedByMe ?? false}
          initialCount={publicWish.lovesCount ?? 0}
        />
        <span className="flex shrink-0 items-center gap-1">
          <BookmarkButton targetType="wish" targetId={publicWish.publicId} initialSaved={savedInitial} />
          {canAct ? (
            <>
              <ReportDialog targetType="wish" targetId={publicWish.publicId} />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gap-1.5 rounded-md text-muted-foreground"
                onClick={() => void hide()}
              >
                <EyeOff className="size-3.5" aria-hidden />
                {copy.wishCard.hide}
              </Button>
            </>
          ) : null}
        </span>
      </div>
    </div>
  );
}

function OwnerWishPreview({
  wish,
  compact,
  priority,
  className,
  savedInitial,
}: {
  wish: Extract<AnyWishView, { audience: "owner" }>;
  compact?: boolean;
  priority?: boolean;
  className?: string;
  savedInitial?: boolean;
}) {
  const theme = getWishTheme(wish.relationship);
  const occasion = getOccasion(wish.occassion);
  const cover = wish.imageUrls?.[0];
  const imageCount = wish.imageUrls?.length ?? 0;

  return (
    <div
      className={cn(
        "group card-hover relative flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-card",
        className
      )}
    >
      <Link
        href={routes.wishLink(wish.wishId)}
        aria-label={copy.wishCard.openLabel(wish.recipientName)}
        className="flex flex-1 flex-col"
      >
        <div className={cn("relative overflow-hidden bg-surface-muted", compact ? "h-32" : "h-52")}>
          {cover ? (
            <Image
              src={cover}
              alt={copy.wishCard.memoryAlt(wish.recipientName)}
              fill
              priority={priority}
              sizes={compact ? "320px" : "(max-width: 768px) 100vw, 33vw"}
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="absolute inset-0 grid place-items-center">
              <Gift className="size-10 text-muted-foreground" aria-hidden />
            </div>
          )}
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-background px-2.5 py-1 text-caption font-semibold text-foreground shadow-card">
              {occasion.label}
            </span>
            {imageCount > 1 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-foreground px-2.5 py-1 text-caption font-medium text-background">
                <Images className="size-3" aria-hidden />
                {imageCount}
              </span>
            )}
          </div>
        </div>

        <div className={cn("flex flex-1 flex-col gap-3", compact ? "p-4" : "p-5")}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-display text-h3 text-foreground">{wish.recipientName}</p>
              <p className="mt-0.5 text-caption text-muted-foreground">{theme.label}</p>
            </div>
            <span className="shrink-0 text-caption text-muted-foreground">
              {formatWishDate(wish.createdAt)}
            </span>
          </div>
          {!compact && wish.description && (
            <p className="line-clamp-2 text-small leading-6 text-muted-foreground">{wish.description}</p>
          )}
        </div>
      </Link>

      <div
        className={cn(
          "flex items-center justify-between gap-2 border-t border-border text-caption text-muted-foreground",
          compact ? "mx-4 py-3" : "mx-5 py-3"
        )}
      >
        <span className="truncate">
          {copy.insights.opens}: {wish.opensCount} · {copy.insights.loves}: {wish.lovesCount}
        </span>
        <span className="flex shrink-0 items-center gap-1">
          <Badge variant="soft" className="shrink-0">
            {wish.visibility}
          </Badge>
          <BookmarkButton targetType="wish" targetId={wish.wishId} initialSaved={savedInitial} />
        </span>
      </div>
    </div>
  );
}
