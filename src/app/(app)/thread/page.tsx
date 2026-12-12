"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AutoFeatureIntro } from "@/components/intro/FeatureIntro";
import { PageHelp } from "@/components/intro/PageHelp";
import Link from "next/link";
import { motion } from "framer-motion";
import { Lock, MessageCircle, RefreshCw, Search } from "lucide-react";

import { CreateThreadDialog } from "@/components/threads/CreateThreadDialog";
import { BookmarkButton } from "@/components/saved/BookmarkButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { threadTopics } from "@/config/threads";
import { routes } from "@/config/site";
import { copy } from "@/config/copy";
import { listItem, staggerContainer } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { ThreadView } from "@/modules/threads/threads.service";

const topicLabel = new Map<string, string>(threadTopics.map((t) => [t.id, t.label]));

export default function ThreadListPage() {
  const [threads, setThreads] = useState<ThreadView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<string>("all");
  const [sort, setSort] = useState<"new" | "active">("new");
  const debounceRef = useRef<number | undefined>(undefined);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ sort });
      if (topic !== "all") params.set("topic", topic);
      if (query.trim()) params.set("q", query.trim());
      const response = await fetch(`/api/threads?${params}`);
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) throw new Error("load failed");
      setThreads(data.threads ?? []);
    } catch {
      setError(copy.threads.loadFailed);
    } finally {
      setLoading(false);
    }
  }, [query, sort, topic]);

  useEffect(() => {
    window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => void load(), 250);
    return () => window.clearTimeout(debounceRef.current);
  }, [load]);

  return (
    <div className="container-page py-10 sm:py-14">
      <AutoFeatureIntro feature="threads" />
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <Badge variant="brand" className="rounded-full px-3 py-1">
            {copy.threads.eyebrow}
          </Badge>
          <div className="flex items-start gap-2">
            <h1 className="text-balance font-display text-h1">{copy.threads.title}</h1>
            <PageHelp feature="threads" />
          </div>
          <p className="max-w-xl text-small leading-6 text-muted-foreground">
            {copy.threads.body}
          </p>
        </div>
        <CreateThreadDialog />
      </div>

      <div className="mt-8 flex flex-col gap-4 rounded-lg border border-border bg-card p-4 shadow-card lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={copy.threads.searchPlaceholder}
            className="h-10 rounded-md pl-9"
            aria-label={copy.threads.searchPlaceholder}
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[{ id: "all", label: "All" }, ...threadTopics].map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={topic === item.id}
              onClick={() => setTopic(item.id)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground",
                topic === item.id && "bg-foreground text-background hover:bg-foreground hover:text-background"
              )}
            >
              {item.label}
            </button>
          ))}
          <span className="mx-1 hidden h-5 w-px bg-border sm:block" aria-hidden />
          {(
            [
              { id: "new", label: copy.threads.sortNew },
              { id: "active", label: copy.threads.sortActive },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={sort === item.id}
              onClick={() => setSort(item.id)}
              className={cn(
                "rounded-full px-3 py-1.5 text-caption font-semibold text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground",
                sort === item.id && "bg-primary/10 text-primary"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-3 rounded-lg border border-border bg-card p-5">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-full" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-lg border border-dashed border-border bg-card p-10 text-center">
            <p className="text-sm text-muted-foreground">{error}</p>
            <Button
              variant="outline"
              className="mt-4 rounded-md"
              onClick={() => void load()}
            >
              <RefreshCw className="size-4" aria-hidden />
              {copy.common.tryAgain}
            </Button>
          </div>
        ) : threads.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-surface-muted px-6 py-16 text-center">
            <h2 className="font-display text-h2 text-foreground">{copy.threads.emptyTitle}</h2>
            <p className="mx-auto mt-2 max-w-md text-small leading-6 text-muted-foreground">
              {copy.threads.emptyBody}
            </p>
            <div className="mt-6">
              <CreateThreadDialog />
            </div>
          </div>
        ) : (
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="show"
            className="space-y-3"
          >
            {threads.map((thread) => (
              <motion.div key={thread.id} variants={listItem}>
                <div className="relative">
                <Link
                  href={routes.thread(thread.id)}
                  className="block rounded-lg border border-border bg-card p-5 shadow-card card-hover"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="soft" className="rounded-full">
                      {topicLabel.get(thread.topic) ?? thread.topic}
                    </Badge>
                    {thread.locked ? (
                      <span className="inline-flex items-center gap-1 text-caption text-muted-foreground">
                        <Lock className="size-3.5" aria-hidden />
                        Locked
                      </span>
                    ) : null}
                    <span className="ml-auto text-caption text-muted-foreground">
                      {new Date(thread.lastActivityAt).toLocaleDateString("en", {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                  <h2 className="mt-3 font-display text-h3 text-foreground">{thread.title}</h2>
                  <p className="mt-1.5 line-clamp-2 text-small leading-6 text-muted-foreground">
                    {thread.body}
                  </p>
                  <div className="mt-4 flex items-center gap-4 text-caption text-muted-foreground">
                    <span>{thread.authorAlias}</span>
                    <span className="inline-flex items-center gap-1.5">
                      <MessageCircle className="size-3.5" aria-hidden />
                      {thread.replyCount}
                    </span>
                  </div>
                </Link>
                <span className="absolute right-3 top-3">
                  <BookmarkButton targetType="thread" targetId={thread.id} />
                </span>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </div>
  );
}
