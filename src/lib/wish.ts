import type {
  OwnerWishView,
  PublicWishView,
  WishPreviewData,
  WishVisibility,
} from "@/types/wish";

/** Missing/invalid visibility (legacy wishes) is treated as "unlisted". */
export function normalizeVisibility(value?: string | null): WishVisibility {
  return value === "private" || value === "community" ? value : "unlisted";
}

export function isWishOwner(wish: { createdBy?: string | null }, username?: string | null): boolean {
  if (!wish.createdBy || !username) return false;
  return wish.createdBy.toLowerCase() === username.toLowerCase();
}

/** Relationship label only — colour comes from design tokens, not per-type hues. */
export type WishTheme = {
  label: string;
};

const labels: Record<string, string> = {
  lover: "Lover",
  girlFriend: "Girlfriend",
  boyFriend: "Boyfriend",
  husband: "Husband",
  friend: "Friend",
  bestFriend: "Best friend",
  sister: "Sister",
  brother: "Brother",
  mother: "Mother",
  father: "Father",
  one_sided: "Secret crush",
  nothing: "Just because",
};

const fallbackTheme: WishTheme = { label: "Someone special" };

export const wishThemes: Record<string, WishTheme> = Object.fromEntries(
  Object.entries(labels).map(([key, label]) => [key, { label }])
);

export const occasionStyles: Record<string, { label: string }> = {
  birthday: { label: "Birthday" },
  anniversary: { label: "Anniversary" },
  valentine: { label: "Valentine" },
  propose: { label: "Proposal" },
  casual: { label: "Just because" },
};

export function getWishTheme(relationship?: string): WishTheme {
  if (!relationship) return fallbackTheme;
  return wishThemes[relationship] ?? fallbackTheme;
}

export function getOccasion(occasion?: string) {
  if (!occasion) return occasionStyles.casual;
  return occasionStyles[occasion] ?? occasionStyles.casual;
}

export function calculateAge(dateOfBirth?: string): number | null {
  if (!dateOfBirth) return null;
  const birth = new Date(dateOfBirth);
  if (Number.isNaN(birth.getTime())) return null;

  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const monthDiff = now.getMonth() - birth.getMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && now.getDate() < birth.getDate())
  ) {
    age -= 1;
  }

  return age >= 0 && age <= 130 ? age : null;
}

export function formatWishDate(value?: string): string {
  if (!value) return "Just now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Just now";

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function strArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((url): url is string => typeof url === "string")
    : [];
}

/** Validate/normalize a PUBLIC DTO from /api/feed. Drops everything else. */
export function normalizePublicWish(input: unknown): (PublicWishView & { lovedByMe?: boolean }) | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  const publicId = typeof raw.publicId === "string" ? raw.publicId : "";
  if (!publicId || typeof raw.description !== "string") return null;
  return {
    audience: "public",
    publicId,
    description: raw.description,
    occassionLabel:
      typeof raw.occassionLabel === "string" ? raw.occassionLabel : undefined,
    imageUrls: strArray(raw.imageUrls),
    celebrationPresetId:
      typeof raw.celebrationPresetId === "string" ? raw.celebrationPresetId : "global-default",
    lovesCount: typeof raw.lovesCount === "number" ? raw.lovesCount : 0,
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : new Date().toISOString(),
    lovedByMe: raw.lovedByMe === true,
  };
}

/**
 * Validate/normalize an OWNER DTO from /api/wishid/[user] (dashboard).
 * Returns null for anything that is not an owner view — public data must
 * go through normalizePublicWish instead.
 */
export function normalizeWish(input: unknown): WishPreviewData | null {
  const pub = normalizePublicWish(input);
  if (pub) return pub;

  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  if (raw.audience !== "owner") return null;
  const wishId = typeof raw.wishId === "string" ? raw.wishId : "";
  const recipientName =
    typeof raw.recipientName === "string" ? raw.recipientName : "";
  if (!wishId || !recipientName) return null;

  const owner: OwnerWishView = {
    audience: "owner",
    wishId,
    publicId: typeof raw.publicId === "string" ? raw.publicId : undefined,
    recipientName,
    createdBy: typeof raw.createdBy === "string" ? raw.createdBy : "",
    relationship:
      typeof raw.relationship === "string" ? raw.relationship : undefined,
    occassion: typeof raw.occassion === "string" ? raw.occassion : undefined,
    description: typeof raw.description === "string" ? raw.description : "",
    imageUrls: strArray(raw.imageUrls),
    visibility: normalizeVisibility(
      typeof raw.visibility === "string" ? raw.visibility : undefined
    ),
    showRelationOnLink: raw.showRelationOnLink !== false,
    includeOccasionInPublic: raw.includeOccasionInPublic !== false,
    includePhotoInPublic: raw.includePhotoInPublic === true,
    senderDisplayMode:
      raw.senderDisplayMode === "nickname" || raw.senderDisplayMode === "secret"
        ? raw.senderDisplayMode
        : "named",
    celebrationPresetId:
      typeof raw.celebrationPresetId === "string" ? raw.celebrationPresetId : "global-default",
    lovesCount: typeof raw.lovesCount === "number" ? raw.lovesCount : 0,
    opensCount: typeof raw.opensCount === "number" ? raw.opensCount : 0,
    songNote: typeof raw.songNote === "string" ? raw.songNote : undefined,
    scheduledFor:
      typeof raw.scheduledFor === "string" ? raw.scheduledFor : undefined,
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : new Date().toISOString(),
    dateOfBirth:
      typeof raw.dateOfBirth === "string" ? raw.dateOfBirth : undefined,
  };
  return owner;
}
