/**
 * Wish presenter — the ONLY way wish data leaves the server.
 *
 * Three audiences (Phase A):
 * - owner: everything (the person who made the wish)
 * - link:  someone opening the direct share link ("Made by X for Y");
 *          relationship only when the owner allows it
 * - public: community surfaces (feed, landing, search, saved, sitemap, OG).
 *          Message, optional occasion label, optional photo, love count.
 *          NEVER sender/recipient names, relationship, owner id or share id.
 *
 * Every DTO is built from an allow list — fields are picked, never deleted
 * from a raw document. Public Mongo queries must use PUBLIC_WISH_PROJECTION
 * so private fields are never even loaded.
 */
import { randomUUID } from "node:crypto";

import {
  normalizeOccasion,
  normalizeRelationship,
  occasionLabels,
  relationshipLabels,
} from "@/config/celebrations";
import { resolveCelebrationPresetId } from "@/lib/celebration";
import { normalizeVisibility } from "@/lib/wish";
import type { WishShape } from "./wish.types";
import type {
  LinkWishView,
  OwnerWishView,
  PublicWishView,
  SenderDisplayMode,
  WishAudience,
} from "@/types/wish";

export type { WishAudience };

/**
 * Mongo projection for public queries: private fields are never loaded —
 * no names, no relationship, no share id. The celebration preset id is
 * resolved and stored on the document at write time (owner-scoped writes),
 * so public reads never need the relationship at all. Legacy documents
 * without a stored preset fall back to the occasion default inside the
 * presenter (still without loading the relationship).
 */
export const PUBLIC_WISH_PROJECTION =
  "publicId description occassion imageUrls includeOccasionInPublic includePhotoInPublic celebrationPresetId lovesCount createdAt visibility isHiddenByReports scheduledFor";

const SECRET_SENDER_LABEL = "someone who cares";

function toDateString(value?: Date | string | null): string | undefined {
  if (!value) return undefined;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function presetIdFor(wish: WishShape): string {
  return (
    wish.celebrationPresetId ??
    resolveCelebrationPresetId({
      occasion: wish.occassion,
      relationship: wish.relationship,
    })
  );
}

export function senderModeOf(wish: WishShape): SenderDisplayMode {
  return wish.senderDisplayMode === "nickname" || wish.senderDisplayMode === "secret"
    ? wish.senderDisplayMode
    : "named";
}

/** Owner view — everything, for the person who made the wish. */
export function toOwnerView(wish: WishShape): OwnerWishView {
  return {
    audience: "owner",
    wishId: wish.wishId,
    publicId: wish.publicId ?? undefined,
    recipientName: wish.recipientName,
    createdBy: wish.createdBy,
    relationship: wish.relationship,
    occassion: wish.occassion,
    description: wish.description,
    imageUrls: Array.isArray(wish.imageUrls) ? wish.imageUrls : [],
    visibility: normalizeVisibility(wish.visibility),
    showRelationOnLink: wish.showRelationOnLink !== false,
    includeOccasionInPublic: wish.includeOccasionInPublic !== false,
    includePhotoInPublic: wish.includePhotoInPublic === true,
    senderDisplayMode: senderModeOf(wish),
    celebrationPresetId: presetIdFor(wish),
    lovesCount: wish.lovesCount ?? 0,
    opensCount: wish.opensCount ?? 0,
    savesCount: wish.savesCount ?? 0,
    yearlyReminder: wish.yearlyReminder === true,
    songNote: wish.songNote ?? undefined,
    scheduledFor: toDateString(wish.scheduledFor),
    createdAt: toDateString(wish.createdAt) ?? new Date().toISOString(),
    dateOfBirth: toDateString(wish.dateOfBirth),
  };
}

/**
 * Link view — for whoever opens the direct share link.
 * `senderNickname` is resolved by the caller (needs a user lookup);
 * the presenter itself stays pure.
 */
export function toLinkView(
  wish: WishShape,
  opts: { senderNickname?: string | null } = {}
): LinkWishView {
  const mode = senderModeOf(wish);
  const senderDisplay =
    mode === "secret"
      ? SECRET_SENDER_LABEL
      : mode === "nickname"
        ? (opts.senderNickname ?? wish.createdBy)
        : wish.createdBy;

  const showRelation = wish.showRelationOnLink !== false;

  return {
    audience: "link",
    wishId: wish.wishId,
    senderDisplay,
    senderMode: mode,
    recipientName: wish.recipientName,
    // Relationship leaves the server only for the link audience, and only
    // when the owner allowed it. The celebration preset is resolved from
    // the server side either way.
    relationship: showRelation
      ? relationshipLabels[normalizeRelationship(wish.relationship)]
      : undefined,
    occassion: wish.occassion,
    description: wish.description,
    imageUrls: Array.isArray(wish.imageUrls) ? wish.imageUrls : [],
    celebrationPresetId: presetIdFor(wish),
    songNote: wish.songNote ?? undefined,
    visibility: normalizeVisibility(wish.visibility),
    createdAt: toDateString(wish.createdAt) ?? new Date().toISOString(),
    dateOfBirth: toDateString(wish.dateOfBirth),
    scheduledFor: toDateString(wish.scheduledFor),
  };
}

/** Public view — community surfaces. Allow list only; nothing identifying. */
export function toPublicView(wish: WishShape): PublicWishView | null {
  if (!wish.publicId) return null;
  const includeOccasion = wish.includeOccasionInPublic !== false;
  const includePhoto = wish.includePhotoInPublic === true;
  const firstImage = Array.isArray(wish.imageUrls) ? wish.imageUrls[0] : undefined;

  return {
    audience: "public",
    publicId: wish.publicId,
    description: wish.description,
    occassionLabel: includeOccasion
      ? occasionLabels[normalizeOccasion(wish.occassion)]
      : undefined,
    imageUrls: includePhoto && firstImage ? [firstImage] : [],
    celebrationPresetId: presetIdFor(wish),
    lovesCount: wish.lovesCount ?? 0,
    createdAt: toDateString(wish.createdAt) ?? new Date().toISOString(),
  };
}

/** Generate a public id. Random, never derived from the share id. */
export function newPublicId(): string {
  return randomUUID();
}
