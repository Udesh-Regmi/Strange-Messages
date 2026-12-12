"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AutoFeatureIntro } from "@/components/intro/FeatureIntro";
import { PageHelp } from "@/components/intro/PageHelp";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Gift, RefreshCw, Search, Sparkles, Users } from "lucide-react";

import { WishPreviewCard } from "@/components/wishes/WishPreviewCard";
import { EmptyState } from "@/components/site/EmptyState";
import { ErrorState } from "@/components/site/ErrorState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useCopy } from "@/components/i18n/LanguageProvider";
import { occasionLabels, occasionValues } from "@/config/celebrations";
import { copy } from "@/config/copy";
import { routes } from "@/config/site";
import { useWishes } from "@/hooks/use-wishes";
import { listItem } from "@/lib/motion";
import { cn } from "@/lib/utils";

type SortId = "new" | "loved";

function FeedSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-hidden>
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="overflow-hidden rounded-lg border border-border bg-card">
          <Skeleton className="h-52 w-full rounded-none" />
          <div className="space-y-3 p-5">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function FeedPage() {
  const t = useCopy();
  const [sort, setSort] = useState<SortId>("new");
  const [occasion, setOccasion] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const { wishes, isLoading, isLoadingMore, error, refresh, loadMore, hasMore } = useWishes({
    sort,
    occasion,
    limit: 24,
  });
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Search only ever matches the public message text (+ occasion label).
  const filteredWishes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return wishes;
    return wishes.filter(
      (w) =>
        w.description.toLowerCase().includes(q) ||
        (w.occassionLabel ?? "").toLowerCase().includes(q)
    );
  }, [wishes, query]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && !isLoading) void loadMore();
      },
      { rootMargin: "600px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, isLoading, loadMore]);

  const sortTabs: { id: SortId; label: string }[] = [
    { id: "new", label: copy.feedSort.newLabel },
    { id: "loved", label: copy.feedSort.lovedLabel },
  ];

  return (
    <div className="container-page py-10 sm:py-14">
      <AutoFeatureIntro feature="shared-wishes" />
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-4">
          <Badge variant="brand" className="rounded-full px-3 py-1">
            <Users className="size-3" aria-hidden />
            {t.feed.eyebrow}
          </Badge>
          <div className="space-y-2">
            <div className="flex items-start gap-2">
              <h1 className="text-balance font-display text-h1" data-tour="shared-wishes">{t.feed.title}</h1>
              <PageHelp feature="shared-wishes" />
            </div>
            <p className="max-w-2xl text-pretty text-base leading-7 text-muted-foreground">
              {t.feed.bodyPrefix}{" "}
              <Link href={routes.wishCreate} className="font-medium text-primary underline-offset-4 hover:underline">
                {t.feed.bodyLink}
              </Link>{" "}
              {t.feed.bodySuffix}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="rounded-md">
            <Link href={routes.connections}>
              <Users className="size-4" aria-hidden />
              {t.feed.connections}
            </Link>
          </Button>
          <Button asChild className="rounded-md">
            <Link href={routes.wishCreate}>
              <Sparkles className="size-4" aria-hidden />
              {t.feed.createWish}
            </Link>
          </Button>
        </div>
      </div>

      <div className="mt-10 flex flex-col gap-4 rounded-lg border border-border bg-card p-4 shadow-card">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={copy.feed.searchInMessage}
              className="h-10 rounded-full border-border bg-surface-muted pl-9"
              aria-label="Search wish messages"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Sort wishes">
            {sortTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={sort === tab.id}
                onClick={() => setSort(tab.id)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  sort === tab.id && "bg-foreground text-background hover:bg-foreground hover:text-background"
                )}
              >
                {tab.label}
              </button>
            ))}
            <Button
              variant="ghost"
              size="icon"
              className="size-8 rounded-md"
              onClick={() => void refresh()}
              disabled={isLoading}
              aria-label={copy.feed.refreshLabel}
            >
              <RefreshCw className={cn("size-4", isLoading && "animate-spin")} aria-hidden />
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" aria-label="Filter by occasion">
          <button
            type="button"
            onClick={() => setOccasion(null)}
            aria-pressed={occasion === null}
            className={cn(
              "rounded-full px-3 py-1 text-caption font-medium text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              occasion === null && "bg-foreground text-background hover:bg-foreground"
            )}
          >
            {copy.feedSort.allOccasions}
          </button>
          {occasionValues.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setOccasion(occasion === value ? null : value)}
              aria-pressed={occasion === value}
              className={cn(
                "rounded-full px-3 py-1 text-caption font-medium text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                occasion === value && "bg-foreground text-background hover:bg-foreground"
              )}
            >
              {occasionLabels[value]}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8">
        {isLoading ? (
          <FeedSkeleton />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void refresh()} />
        ) : filteredWishes.length === 0 ? (
          <EmptyState
            icon={Gift}
            title={wishes.length === 0 ? t.feed.emptyTitle : t.feed.noMatchTitle}
            body={wishes.length === 0 ? t.feed.emptyBody : t.feed.noMatchBody}
          >
            <Button asChild className="mt-6 rounded-md">
              <Link href={routes.wishCreate}>
                {wishes.length === 0 ? t.feed.createFirst : t.feed.createWish}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Button>
          </EmptyState>
        ) : (
          <>
            <motion.div layout className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {filteredWishes.map((wish) => (
                  <motion.div
                    key={wish.publicId}
                    layout
                    variants={listItem}
                    initial="hidden"
                    animate="show"
                    exit="exit"
                  >
                    <WishPreviewCard wish={wish} className="h-full" />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>

            <div ref={sentinelRef} className="mt-8 flex flex-col items-center gap-3">
              {isLoadingMore ? (
                <>
                  <FeedSkeleton />
                  <p className="text-caption text-muted-foreground">{copy.feedSort.loadingMore}</p>
                </>
              ) : hasMore ? (
                <Button type="button" variant="outline" className="rounded-md" onClick={() => void loadMore()}>
                  {copy.feedSort.loadMore}
                </Button>
              ) : (
                <p className="text-caption text-muted-foreground">{copy.feedSort.ended}</p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
