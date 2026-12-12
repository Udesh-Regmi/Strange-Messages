/** Connection / chat configuration: limits live here, nowhere else. */

export const connectionConfig = {
  /** Suggestions shown per day (no endless scrolling). */
  dailySuggestions: 10,
  maxPendingRequests: 10,
  /** Days before the same person can be requested again after a decline. */
  declineCooldownDays: 7,
  /** Sender-only delete-for-everyone window. */
  deleteForEveryoneMinutes: 15,
  maxNoteLength: 300,
  maxMessageLength: 2000,
  /** Until mutual reveal level 2, phones/emails/links are masked in chat. */
  maskContactUntilReveal2: true,
  /** Anonymous display names per connection side. */
  aliases: {
    adjectives: ["Quiet", "Slow", "Walk", "Paper", "Morning", "Gentle", "Hidden", "Calm"],
    nouns: ["Sparrow", "River", "Lamp", "Meadow", "Breeze", "Tea", "Path"],
  },
} as const;

export function connectionAlias(seed: string): string {
  // Deterministic per connection+side so the same alias shows all chat long,
  // but different connections get different aliases.
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  const adj = connectionConfig.aliases.adjectives[hash % connectionConfig.aliases.adjectives.length]!;
  const noun =
    connectionConfig.aliases.nouns[Math.floor(hash / 7) % connectionConfig.aliases.nouns.length]!;
  return `${adj}${noun}`;
}
