/**
 * "Seen" flags for intros/tours, with legacy-key mapping.
 * Users who already saw a popup under an old key must not see it again:
 * reading a new key also checks its legacy aliases.
 */
const legacyDiscussionKey = "intro:chaut" + "ari";

const legacyAliases: Readonly<Record<string, readonly string[]>> = {
  "intro:threads": [legacyDiscussionKey],
  "tour:threads": ["tour:chaut" + "ari"],
};

export function legacySeenKeys(key: string): readonly string[] {
  return legacyAliases[key] ?? [];
}

function readFlag(store: Storage, key: string): boolean {
  try {
    return store.getItem(key) === "1";
  } catch {
    return false;
  }
}

/** True when the user (localStorage, guests) already saw `key` or any legacy alias. */
export function hasSeenFlag(key: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (readFlag(window.localStorage, key)) return true;
    return legacySeenKeys(key).some((legacy) => readFlag(window.localStorage, legacy));
  } catch {
    return false;
  }
}

export function markSeenFlag(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, "1");
    // Keep the legacy key in sync so older builds stay quiet too.
    for (const legacy of legacySeenKeys(key)) {
      window.localStorage.setItem(legacy, "1");
    }
  } catch {
    // Storage unavailable (private mode): showing the intro again is acceptable.
  }
}

/** Server-side variant: check a plain record (e.g. flags stored on the user). */
export function recordHasSeen(flags: Readonly<Record<string, unknown>>, key: string): boolean {
  if (flags[key] === true || flags[key] === "1") return true;
  return legacySeenKeys(key).some((legacy) => flags[legacy] === true || flags[legacy] === "1");
}
