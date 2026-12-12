export type WishVisibility = "private" | "unlisted" | "community";
export type WishAudience = "owner" | "link" | "public";
export type SenderDisplayMode = "named" | "nickname" | "secret";

/** Everything. Owner only — never sent to anyone else. */
export type OwnerWishView = {
  audience: "owner";
  wishId: string;
  publicId?: string;
  recipientName: string;
  createdBy: string;
  relationship?: string;
  occassion?: string;
  description: string;
  imageUrls: string[];
  visibility: WishVisibility;
  showRelationOnLink: boolean;
  includeOccasionInPublic: boolean;
  includePhotoInPublic: boolean;
  senderDisplayMode: SenderDisplayMode;
  celebrationPresetId: string;
  lovesCount: number;
  opensCount: number;
  savesCount?: number;
  yearlyReminder?: boolean;
  songNote?: string;
  scheduledFor?: string;
  createdAt: string;
  dateOfBirth?: string;
};

/** Direct-link view. Names allowed; relationship only when the owner allows it. */
export type LinkWishView = {
  audience: "link";
  wishId: string;
  senderDisplay: string;
  senderMode: SenderDisplayMode;
  recipientName: string;
  relationship?: string;
  occassion?: string;
  description: string;
  imageUrls: string[];
  celebrationPresetId: string;
  songNote?: string;
  visibility: WishVisibility;
  createdAt: string;
  dateOfBirth?: string;
  scheduledFor?: string;
};

/** Community surfaces. No names, no relationship, no share id, no owner id. */
export type PublicWishView = {
  audience: "public";
  publicId: string;
  description: string;
  occassionLabel?: string;
  imageUrls: string[];
  celebrationPresetId: string;
  lovesCount: number;
  createdAt: string;
};

export type AnyWishView = OwnerWishView | LinkWishView | PublicWishView;

/** Back-compat aliases for existing imports. */
export type WishPreviewData = OwnerWishView | PublicWishView;
export type WishDetail = LinkWishView & { createdBy?: string };
export type PublicWish = PublicWishView;
