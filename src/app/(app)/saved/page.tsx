"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Bookmark } from "lucide-react";

import { VibeCard } from "@/components/vibe/VibeCard";
import { WishPreviewCard } from "@/components/wishes/WishPreviewCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { copy } from "@/config/copy";
import { routes } from "@/config/site";
import { cn } from "@/lib/utils";
import type { VibeCardView } from "@/lib/vibe";
import type { AnyWishView, PublicWishView } from "@/types/wish";

type SavedThread = {
  id: string;
  title: string;
  topic: string;
  authorAlias: string;
  createdAt: string;
};

export default function SavedPage() {
  const { status } = useSession();
  const [wishes, setWishes] = useState<AnyWishView[]>([]);
  const [lovedWishes, setLovedWishes] = useState<PublicWishView[]>([]);
  const [tab, setTab] = useState<"saved" | "loved">("saved");
  const [threads, setThreads] = useState<SavedThread[]>([]);
  const [vibes, setVibes] = useState<VibeCardView[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status !== "authenticated") {
      if (status !== "loading") setLoading(false);
      return;
    }
    const load = async () => {
      try {
        const response = await fetch("/api/saved");
        const data = await response.json().catch(() => null);
        if (response.ok && data?.success) {
          setWishes(data.wishes ?? []);
          setLovedWishes(data.lovedWishes ?? []);
          setThreads(data.threads ?? []);
          setVibes(data.vibes ?? []);
        }
      } catch {
        // empty state
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [status]);

  if (status !== "authenticated") {
    return (
      <div className="container-page flex min-h-[60vh] items-center justify-center py-16">
        <div className="max-w-md rounded-lg border border-border bg-card p-8 text-center shadow-card">
          <h1 className="font-display text-h2 text-foreground">{copy.saved.title}</h1>
          <p className="mt-2 text-small text-muted-foreground">{copy.wishForm.signInBody}</p>
          <Button asChild className="mt-6 rounded-md">
            <Link href={routes.signIn}>{copy.common.signIn}</Link>
          </Button>
        </div>
      </div>
    );
  }

  const isEmpty =
    wishes.length === 0 && threads.length === 0 && vibes.length === 0 && lovedWishes.length === 0;

  const wishKey = (wish: AnyWishView) =>
    wish.audience === "public" ? wish.publicId : wish.wishId;

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="space-y-3">
        <Badge variant="brand" className="rounded-full px-3 py-1">
          <Bookmark className="size-3" aria-hidden />
          {copy.saved.title}
        </Badge>
        <h1 className="font-display text-h1">{copy.saved.title}</h1>
      </div>

      {loading ? (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-lg" />
          ))}
        </div>
      ) : isEmpty ? (
        <div className="mt-10 rounded-lg border border-dashed border-border bg-surface-muted px-6 py-14 text-center">
          <p className="mx-auto max-w-md text-small text-muted-foreground">{copy.saved.empty}</p>
        </div>
      ) : (
        <div className="mt-10 space-y-12">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Saved collections">
            {(
              [
                { id: "saved", label: copy.savedTabs.saved },
                { id: "loved", label: copy.savedTabs.loved },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  tab === t.id && "bg-foreground text-background hover:bg-foreground hover:text-background"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "saved" && wishes.length > 0 ? (
            <section>
              <h2 className="font-display text-h2 text-foreground">{copy.saved.wishes}</h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {wishes.map((wish) => (
                  <WishPreviewCard key={wishKey(wish)} wish={wish} savedInitial />
                ))}
              </div>
            </section>
          ) : null}

          {tab === "loved" ? (
            <section>
              <h2 className="font-display text-h2 text-foreground">{copy.savedTabs.loved}</h2>
              {lovedWishes.length > 0 ? (
                <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {lovedWishes.map((wish) => (
                    <WishPreviewCard key={wish.publicId} wish={{ ...wish, lovedByMe: true }} />
                  ))}
                </div>
              ) : (
                <div className="mt-5 rounded-lg border border-dashed border-border bg-surface-muted px-6 py-12 text-center">
                  <p className="font-display text-h3 text-foreground">{copy.savedTabs.lovedEmptyTitle}</p>
                  <p className="mx-auto mt-2 max-w-md text-small text-muted-foreground">{copy.savedTabs.lovedEmptyBody}</p>
                  <Button asChild className="mt-5 rounded-md">
                    <Link href={routes.feed}>{copy.savedTabs.lovedEmptyCta}</Link>
                  </Button>
                </div>
              )}
            </section>
          ) : null}

          {threads.length > 0 ? (
            <section>
              <h2 className="font-display text-h2 text-foreground">{copy.saved.threads}</h2>
              <div className="mt-5 space-y-3">
                {threads.map((thread) => (
                  <Link
                    key={thread.id}
                    href={routes.thread(thread.id)}
                    className="block rounded-lg border border-border bg-card p-5 shadow-card card-hover"
                  >
                    <p className="font-display text-h3 text-foreground">{thread.title}</p>
                    <p className="mt-1 text-caption text-muted-foreground">
                      {thread.authorAlias} ·{" "}
                      {new Date(thread.createdAt).toLocaleDateString("en", {
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {vibes.length > 0 ? (
            <section>
              <h2 className="font-display text-h2 text-foreground">{copy.saved.vibes}</h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                {vibes.map((vibe) => (
                  <Link key={vibe.username} href={routes.vibeProfile(vibe.username)}>
                    <VibeCard card={vibe} size="md" />
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
