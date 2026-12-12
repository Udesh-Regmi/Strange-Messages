import type { VibeCardRaw } from "@/lib/vibe";
import type { VibeFieldKey } from "@/config/vibe";

/**
 * Reveal levels (both sides must agree to move up):
 * - 0 Anonymous: alias + avatar colour only (plus shared interests/area
 *   shown by the caller, never via this function)
 * - 1 Nickname: nickname, age range, favourite song, green flag, prompt
 * - 2 Real profile: the full Vibe Card the owner allowed
 */
export const revealLevels = [0, 1, 2] as const;
export type RevealLevel = (typeof revealLevels)[number];

export function normalizeRevealLevel(value: unknown): RevealLevel {
  return value === 1 || value === 2 ? value : 0;
}

const level1Fields: VibeFieldKey[] = [
  "nickname",
  "ageRange",
  "favoriteSong",
  "greenFlag",
  "promptAnswer",
];

/**
 * The ONE function deciding what a viewer may see of a target at a reveal
 * level. All components use it — never custom field checks.
 * `level` is the mutual level between the two people.
 */
export function getVisibleFields(
  target: VibeCardRaw,
  level: RevealLevel
): Partial<Record<VibeFieldKey, boolean>> {
  const ownerAllows = (key: VibeFieldKey) => target.fieldVisibility?.[key] !== false;
  const fields: Partial<Record<VibeFieldKey, boolean>> = {};

  if (level >= 1) {
    for (const key of level1Fields) fields[key] = ownerAllows(key);
  }
  if (level >= 2) {
    for (const key of ["area", "lookingFor", "interests", "photo"] as VibeFieldKey[]) {
      fields[key] = ownerAllows(key);
    }
    // Level 2 includes level 1 fields too.
    for (const key of level1Fields) fields[key] = ownerAllows(key);
  }
  return fields;
}

export function mutualRevealLevel(levelA: number, levelB: number): RevealLevel {
  return normalizeRevealLevel(Math.min(levelA, levelB));
}
