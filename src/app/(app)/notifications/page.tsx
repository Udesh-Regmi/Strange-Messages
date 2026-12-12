"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Bell, CheckCheck, Heart } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { copy } from "@/config/copy";
import { routes } from "@/config/site";
import { cn } from "@/lib/utils";

type NotificationItem = {
  id: string;
  type: keyof typeof copy.notifications.types;
  link: string | null;
  count?: number;
  readAt: string | null;
  createdAt: string;
};

export default function NotificationsPage() {
  const { status } = useSession();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [wishReplies, setWishReplies] = useState<{ id: string; wishId: string; text: string; createdAt: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/notifications");
      const data = await response.json().catch(() => null);
      if (response.ok && data?.success) setItems(data.notifications ?? []);
      try {
        const repliesRes = await fetch("/api/wish-replies");
        const repliesData = await repliesRes.json().catch(() => null);
        if (repliesRes.ok && repliesData?.success) setWishReplies(repliesData.replies ?? []);
      } catch {
        // replies section stays empty
      }
    } catch {
      // empty state
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === "authenticated") void load();
    else if (status !== "loading") setLoading(false);
  }, [status, load]);

  const markAll = async () => {
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    }).catch(() => null);
    await load();
  };

  const open = async (item: NotificationItem) => {
    if (!item.readAt) {
      await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id }),
      }).catch(() => null);
    }
  };

  if (status !== "authenticated") {
    return (
      <div className="container-page flex min-h-[60vh] items-center justify-center py-16">
        <div className="max-w-md rounded-lg border border-border bg-card p-8 text-center shadow-card">
          <h1 className="font-display text-h2 text-foreground">{copy.notifications.title}</h1>
          <p className="mt-2 text-small text-muted-foreground">{copy.wishForm.signInBody}</p>
          <Button asChild className="mt-6 rounded-md">
            <Link href={routes.signIn}>{copy.common.signIn}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page max-w-3xl py-10 sm:py-14">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-3">
          <Badge variant="brand" className="rounded-full px-3 py-1">
            <Bell className="size-3" aria-hidden />
            {copy.notifications.title}
          </Badge>
          <h1 className="font-display text-h1">{copy.notifications.title}</h1>
        </div>
        <Button type="button" variant="outline" className="rounded-md" onClick={() => void markAll()}>
          <CheckCheck className="size-4" aria-hidden />
          {copy.notifications.markAllRead}
        </Button>
      </div>

      {wishReplies.length > 0 ? (
        <section className="mt-10 space-y-3">
          <h2 className="flex items-center gap-2 font-display text-h3 text-foreground">
            <Heart className="size-5 text-primary" aria-hidden />
            {copy.wishReply.title}
          </h2>
          {wishReplies.map((reply) => (
            <div key={reply.id} className="rounded-lg border border-border bg-card p-4 shadow-card">
              <p className="whitespace-pre-wrap text-small leading-6 text-foreground">{reply.text}</p>
              <p className="mt-2 text-caption text-muted-foreground">
                {new Date(reply.createdAt).toLocaleString()} ·{" "}
                <Link href={routes.wishLink(reply.wishId)} className="text-primary hover:underline">
                  Open wish
                </Link>
              </p>
            </div>
          ))}
        </section>
      ) : null}

      <div className="mt-8 space-y-3">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-lg" />
          ))
        ) : items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-surface-muted px-6 py-14 text-center">
            <Bell className="mx-auto size-7 text-muted-foreground" aria-hidden />
            <p className="mx-auto mt-3 max-w-sm text-small text-muted-foreground">
              {copy.notifications.empty}
            </p>
          </div>
        ) : (
          items.map((item) => {
            const content = (
              <div
                className={cn(
                  "flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-4 shadow-card",
                  !item.readAt && "border-primary/40 bg-primary/5"
                )}
              >
                <div>
                  <p className="text-small font-medium text-foreground">
                    {item.type === "wish_loved" && (item.count ?? 1) > 1
                      ? copy.love.batched(item.count ?? 1)
                      : (copy.notifications.types[item.type] ?? item.type)}
                  </p>
                  <p className="mt-0.5 text-caption text-muted-foreground">
                    {new Date(item.createdAt).toLocaleString()}
                  </p>
                </div>
                {!item.readAt ? (
                  <span className="size-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />
                ) : null}
              </div>
            );
            return item.link ? (
              <Link key={item.id} href={item.link} onClick={() => void open(item)}>
                {content}
              </Link>
            ) : (
              <div key={item.id}>{content}</div>
            );
          })
        )}
      </div>
    </div>
  );
}
