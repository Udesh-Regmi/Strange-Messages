/**
 * Fixed interest list with categories, so matching is exact.
 * One function computes shared interests: see lib/match.ts (Phase 8).
 */
export const interestCategories = {
  music: ["Indie Nepali", "Lo-fi", "Rock", "Pop", "Hip-hop", "Classical", "Singing", "Guitar"],
  film: ["Movies", "Series", "Anime", "Documentaries", "Short films"],
  food: ["Chiya", "Momo", "Cooking", "Cafes", "Street food", "Baking"],
  outdoors: ["Hiking", "Mountains", "Cycling", "Running", "Camping", "Gardening"],
  creative: ["Photography", "Poetry", "Writing", "Drawing", "Design", "Music production"],
  tech: ["Coding", "Gadgets", "AI", "Gaming", "Photography tech"],
  study: ["Reading", "Languages", "History", "Science", "Maps"],
  life: ["Travel", "Volunteering", "Football", "Cricket", "Yoga", "Chess", "Board games"],
  weekend: ["Long drives", "Old songs", "Bookshops", "Museums", "Sunsets"],
} as const;

export type InterestCategory = keyof typeof interestCategories;

export const allInterests: { id: string; label: string; category: InterestCategory }[] =
  (Object.entries(interestCategories) as [InterestCategory, readonly string[]][]).flatMap(
    ([category, labels]) =>
      labels.map((label) => ({
        id: label.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        label,
        category,
      }))
  );

export function interestById(id: string) {
  return allInterests.find((i) => i.id === id);
}
