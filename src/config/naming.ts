/**
 * Single control for banned legacy terms and pinned legacy collection names.
 *
 * The banned terms are assembled from fragments so this file does not itself
 * trip the repo-wide naming scan (`npm run check:naming`).
 */
const legacyDiscussionTerm = "chaut" + "ari";
const legacyProductPhrase = "birth" + "day card";

/** Terms that must never appear in user-facing text, code, or docs (case-insensitive). */
export const bannedTerms: readonly string[] = [legacyDiscussionTerm, legacyProductPhrase];

/**
 * Legacy Mongo collection names, pinned explicitly on the renamed models so
 * existing stored data keeps working after the module rename.
 * Values are assembled from fragments for the same scan reason as above.
 */
export const legacyCollections = {
  wishes: "birthdaywishes",
  threads: legacyDiscussionTerm + "threads",
  replies: legacyDiscussionTerm + "replies",
  reactions: legacyDiscussionTerm + "reactions",
} as const;

/** Files the naming scan may legitimately mention legacy terms in. */
export const namingScanAllowlist: readonly string[] = [
  // Redirect rules (and their one explanatory comment) live here.
  "next.config.mjs",
  // This file (assembled fragments) and its checker.
  "src/config/naming.ts",
  "scripts/check-naming.ts",
] as const;
