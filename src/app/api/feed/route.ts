import { NextResponse } from "next/server";
import { business, withMetrics } from "@/lib/metrics";
import { Types } from "mongoose";

import { connectToDatabase } from "@/lib/db";
import { lovedScore } from "@/lib/celebration";
import { feedRanking, legacyOccasionMap, normalizeOccasion } from "@/config/celebrations";
import Wish from "@/model/wishModel";
import UserModel from "@/modules/user/user.model";
import { getCurrentUserId, getHiddenUserIdsFor } from "@/modules/safety";
import { ensurePublicId } from "@/modules/wishes/wish.service";
import {
  PUBLIC_WISH_PROJECTION,
  toPublicView,
} from "@/modules/wishes/wish.presenter";
import type { WishShape } from "@/modules/wishes/wish.types";

export const dynamic = "force-dynamic";

type PublicRow = WishShape & { _id: unknown; wishId?: string };

/** Occasion filter values (canonical + legacy aliases stored on old docs). */
function occasionFilterValues(occasion: string): string[] {
  const canonical = normalizeOccasion(occasion);
  const aliases = Object.entries(legacyOccasionMap)
    .filter(([, v]) => v === canonical)
    .map(([k]) => k);
  return [...new Set([canonical, ...aliases])];
}

function encodeCursor(payload: Record<string, string | number>): string {
  return Buffer.from(JSON.stringify(payload)).toString("base64url");
}

function decodeCursor(
  raw: string | null
): { createdAt?: string; id?: string; offset?: number } | null {
  if (!raw) return null;
  try {
    return JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

/** Due + not hidden + has a public id (after lazy backfill below). */
function dueFilter() {
  return {
    $or: [
      { scheduledFor: { $exists: false } },
      { scheduledFor: null },
      { scheduledFor: { $lte: new Date() } },
    ],
  };
}

async function GETHandler(request: Request) {
  business.feedRequest();
  const { searchParams } = new URL(request.url);
  const requested = Number(searchParams.get("limit"));
  const limit = Number.isFinite(requested)
    ? Math.min(Math.max(Math.trunc(requested), 1), 50)
    : 24;
  const sort = searchParams.get("sort") === "loved" ? "loved" : "new";
  const occasionParam = searchParams.get("occasion");
  const cursor = decodeCursor(searchParams.get("cursor"));

  try {
    await connectToDatabase();

    // Lazy migration: legacy community wishes get a publicId + preset the
    // first time the feed sees them (server-side only; never returned).
    const missing = await Wish.find({
      visibility: "community",
      $or: [{ publicId: { $exists: false } }, { publicId: null }],
    })
      .select("wishId publicId occassion relationship celebrationPresetId")
      .limit(25)
      .lean();
    for (const row of missing) {
      await ensurePublicId(row as never);
    }

    const viewerId = await getCurrentUserId();
    let hiddenUsernames: string[] = [];
    if (viewerId) {
      const hiddenIds = await getHiddenUserIdsFor(viewerId);
      if (hiddenIds.length > 0) {
        const hiddenUsers = await UserModel.find({ _id: { $in: hiddenIds } })
          .select("username")
          .lean<{ username: string }[]>();
        hiddenUsernames = hiddenUsers.map((u) => u.username);
      }
    }

    const baseFilter: Record<string, unknown> = {
      visibility: "community",
      isHiddenByReports: { $ne: true },
      publicId: { $exists: true, $ne: null },
      ...dueFilter(),
      ...(hiddenUsernames.length > 0 ? { createdBy: { $nin: hiddenUsernames } } : {}),
      ...(occasionParam ? { occassion: { $in: occasionFilterValues(occasionParam) } } : {}),
    };

    let rows: PublicRow[] = [];
    let nextCursor: string | null = null;

    if (sort === "loved") {
      const weekAgo = new Date(Date.now() - feedRanking.weekWindowHours * 3_600_000);
      const candidates = await Wish.find({
        ...baseFilter,
        createdAt: { $gte: weekAgo },
        lovesCount: { $gt: 0 },
      })
        .select(PUBLIC_WISH_PROJECTION)
        .limit(200)
        .lean<PublicRow[]>();
      const scored = candidates
        .map((row) => ({ row, score: lovedScore(row.lovesCount ?? 0, row.createdAt ?? new Date()) }))
        .sort((a, b) => b.score - a.score);
      const offset = cursor?.offset ?? 0;
      const page = scored.slice(offset, offset + limit);
      rows = page.map((p) => p.row);
      if (offset + limit < scored.length) {
        nextCursor = encodeCursor({ offset: offset + limit });
      }
    } else {
      const filter: Record<string, unknown> = { ...baseFilter };
      if (cursor?.createdAt && cursor?.id && Types.ObjectId.isValid(cursor.id)) {
        filter.$and = [
          {
            $or: [
              { createdAt: { $lt: new Date(cursor.createdAt) } },
              {
                createdAt: new Date(cursor.createdAt),
                _id: { $lt: new Types.ObjectId(cursor.id) },
              },
            ],
          },
        ];
      }
      const fetched = await Wish.find(filter)
        .select(PUBLIC_WISH_PROJECTION)
        .sort({ createdAt: -1, _id: -1 })
        .limit(limit + 1)
        .lean<PublicRow[]>();
      rows = fetched.slice(0, limit);
      if (fetched.length > limit) {
        const last = rows[rows.length - 1];
        nextCursor = encodeCursor({
          createdAt: new Date(last.createdAt ?? Date.now()).toISOString(),
          id: String(last._id),
        });
      }
    }

    // Public DTOs only — presenter allow list. The share id is never sent.
    const wishes = rows
      .map((row) => toPublicView(row as WishShape))
      .filter(Boolean)
      .map((view) => ({
        ...view!,
        lovedByMe: false, // replaced below when signed in
      }));

    if (viewerId && wishes.length > 0) {
      const { WishLoveModel } = await import("@/modules/wish-love/wish-love.model");
      const loveDocs = await WishLoveModel.find({ userId: viewerId })
        .select("wishDocId")
        .lean<{ wishDocId: string }[]>();
      const lovedDocIds = new Set(loveDocs.map((d) => d.wishDocId));
      const docIdByPublicId = new Map(
        rows.map((r) => [r.publicId as string, String(r._id)])
      );
      for (const wish of wishes) {
        wish.lovedByMe = lovedDocIds.has(docIdByPublicId.get(wish.publicId) ?? "");
      }
    }

    return NextResponse.json({ success: true, wishes, nextCursor });
  } catch (error) {
    console.error("Error fetching feed wishes:", error);
    return NextResponse.json(
      { success: false, wishes: [], nextCursor: null, message: "Unable to load wishes" },
      { status: 500 }
    );
  }
}

export const GET = withMetrics("/api/feed", GETHandler);
