"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { normalizePublicWish } from "@/lib/wish";
import type { PublicWishView } from "@/types/wish";

export type FeedWish = PublicWishView & { lovedByMe?: boolean };

type FeedResponse = {
  success?: boolean;
  wishes?: unknown[];
  nextCursor?: string | null;
};

/**
 * Community feed (public DTOs only — no names, no relationship, no share ids).
 * Cursor pagination: pass sort/occasion, call loadMore() for the next page.
 */
export function useWishes(opts: { sort?: "new" | "loved"; occasion?: string | null; limit?: number } = {}) {
  const { sort = "new", occasion = null, limit = 24 } = opts;
  const [wishes, setWishes] = useState<FeedWish[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const cursorRef = useRef<string | null>(null);

  const fetchPage = useCallback(
    async (cursor: string | null) => {
      const params = new URLSearchParams({ limit: String(limit), sort });
      if (occasion) params.set("occasion", occasion);
      if (cursor) params.set("cursor", cursor);
      const res = await fetch(`/api/feed?${params.toString()}`);
      const data = (await res.json().catch(() => null)) as FeedResponse | null;
      if (!res.ok || !data?.success) throw new Error("feed unavailable");
      const list = (data.wishes ?? [])
        .map(normalizePublicWish)
        .filter((w): w is FeedWish => w !== null);
      return { list, nextCursor: data.nextCursor ?? null };
    },
    [limit, sort, occasion]
  );

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { list, nextCursor: nc } = await fetchPage(null);
      cursorRef.current = nc;
      setNextCursor(nc);
      setWishes(list);
    } catch (err) {
      console.error("Failed to load wishes", err);
      setError("Wishes are taking a little break. Try again in a moment.");
    } finally {
      setIsLoading(false);
    }
  }, [fetchPage]);

  const loadMore = useCallback(async () => {
    const cursor = cursorRef.current;
    if (!cursor || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const { list, nextCursor: nc } = await fetchPage(cursor);
      cursorRef.current = nc;
      setNextCursor(nc);
      setWishes((prev) => {
        const seen = new Set(prev.map((w) => w.publicId));
        return [...prev, ...list.filter((w) => !seen.has(w.publicId))];
      });
    } catch {
      // keep what we have; user can retry via refresh
    } finally {
      setIsLoadingMore(false);
    }
  }, [fetchPage, isLoadingMore]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { wishes, isLoading, isLoadingMore, error, refresh, loadMore, hasMore: nextCursor !== null };
}
