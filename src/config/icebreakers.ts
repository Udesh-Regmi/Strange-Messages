/** Icebreaker prompts grouped by mood. One place to change the whole set. */

export const icebreakerGroups = {
  light: [
    { id: "song-repeat", text: "What song is on repeat this week?" },
    { id: "chiya-coffee", text: "Chiya or coffee, and why?" },
    { id: "small-joy", text: "What is a small thing that made your day better?" },
    { id: "weekend-plan", text: "What does a good weekend look like for you?" },
    { id: "comfort-food", text: "Your comfort food, no explanations needed?" },
  ],
  curious: [
    { id: "hidden-talent", text: "A small talent nobody would guess?" },
    { id: "best-sound", text: "Best sound in the world, in your opinion?" },
    { id: "rewatch", text: "A film or series you rewatch when life is loud?" },
    { id: "walk-route", text: "Your favourite walking route?" },
    { id: "learning", text: "Something you are slowly learning right now?" },
  ],
  deep: [
    { id: "kindness", text: "A kindness you still think about years later?" },
    { id: "home-feeling", text: "What makes a place feel like home?" },
    { id: "hard-year", text: "What did a hard year teach you?" },
    { id: "letter-self", text: "What would you tell yourself five years ago?" },
    { id: "quiet-pride", text: "Something you are quietly proud of?" },
  ],
} as const;

export type IcebreakerMood = keyof typeof icebreakerGroups;
export type Icebreaker = { id: string; text: string; mood: IcebreakerMood };

export const allIcebreakers: Icebreaker[] = (
  Object.entries(icebreakerGroups) as [IcebreakerMood, readonly { id: string; text: string }[]][]
).flatMap(([mood, items]) => items.map((item) => ({ ...item, mood })));

export function icebreakerById(id?: string | null): Icebreaker | undefined {
  return allIcebreakers.find((i) => i.id === id);
}

/**
 * Picks `count` icebreakers algorithmically: shuffled, preferring ones not
 * in `avoidIds` (recently used), then filling from the avoided pool.
 */
export function pickIcebreakers(count: number, avoidIds: string[] = []): Icebreaker[] {
  const shuffled = [...allIcebreakers];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
  }
  const avoid = new Set(avoidIds);
  const fresh = shuffled.filter((i) => !avoid.has(i.id));
  const rest = shuffled.filter((i) => avoid.has(i.id));
  return [...fresh, ...rest].slice(0, count);
}
