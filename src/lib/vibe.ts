import type { VibeFieldKey, VibePhotoMode } from "@/config/vibe";

/** Raw document shape shared by server service and client editor. */
export type VibeCardRaw = {
  username: string;
  nickname?: string;
  ageRange?: string;
  area?: string;
  favoriteSong?: string;
  greenFlag?: string;
  promptId?: string;
  promptAnswer?: string;
  lookingFor?: string;
  interests?: string[];
  photoUrl?: string;
  photoMode?: VibePhotoMode;
  visibility?: "public" | "private";
  isAnonymous?: boolean;
  fieldVisibility?: Partial<Record<VibeFieldKey, boolean>>;
  moderationStatus?: "pending" | "approved" | "rejected";
};

/** Serializable, gated shape the VibeCard component renders. */
export type VibeCardView = {
  username: string;
  nickname?: string;
  ageRange?: string;
  area?: string;
  favoriteSong?: string;
  greenFlag?: string;
  promptId?: string;
  promptAnswer?: string;
  lookingFor?: string;
  interests: string[];
  photoUrl?: string;
  photoMode: VibePhotoMode;
  isOwnerPreview?: boolean;
  /** True when the owner created anonymously: @username must not render. */
  hideUsername?: boolean;
};

/**
 * The one gating function for Vibe Cards: a field is shown only when the
 * owner enabled it (missing = shown, for legacy docs). Photo also depends
 * on photoMode. Server uses this for public pages; the editor uses it for
 * live preview (with isOwnerPreview so hidden fields preview dimmed later).
 */
export function toVibeCardView(raw: VibeCardRaw): VibeCardView {
  const shown = (key: VibeFieldKey) => raw.fieldVisibility?.[key] !== false;
  const photoMode = raw.photoMode ?? "clear";

  return {
    username: raw.username,
    nickname: shown("nickname") ? raw.nickname : undefined,
    ageRange: shown("ageRange") ? raw.ageRange : undefined,
    area: shown("area") ? raw.area : undefined,
    favoriteSong: shown("favoriteSong") ? raw.favoriteSong : undefined,
    greenFlag: shown("greenFlag") ? raw.greenFlag : undefined,
    promptId: shown("promptAnswer") ? raw.promptId : undefined,
    promptAnswer: shown("promptAnswer") ? raw.promptAnswer : undefined,
    lookingFor: shown("lookingFor") ? raw.lookingFor : undefined,
    interests: shown("interests") ? (raw.interests ?? []) : [],
    photoUrl:
      shown("photo") && photoMode !== "hidden" ? raw.photoUrl : undefined,
    photoMode,
    hideUsername: Boolean(raw.isAnonymous),
  };
}
