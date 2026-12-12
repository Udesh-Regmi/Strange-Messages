import { Flame, Heart, HeartHandshake, Lightbulb, ThumbsUp, type LucideIcon } from "lucide-react";

/** Thread configuration: topics, icon reactions, aliases, limits. */

export const threadTopics = [
  { id: "general", label: "General" },
  { id: "life", label: "Life & feelings" },
  { id: "study", label: "Study & career" },
  { id: "music-film", label: "Music & films" },
  { id: "food", label: "Food & chiya" },
  { id: "travel", label: "Travel Nepal" },
  { id: "tech", label: "Tech" },
  { id: "sports", label: "Sports" },
  { id: "creative", label: "Creative corner" },
] as const;
export type ThreadTopicId = (typeof threadTopics)[number]["id"];
export const threadTopicIds = threadTopics.map((t) => t.id) as unknown as readonly ThreadTopicId[];

/** Small icon reaction set — icons from lucide, never emojis. */
export const threadReactions: { id: string; label: string; icon: LucideIcon }[] = [
  { id: "heart", label: "Appreciate", icon: Heart },
  { id: "agree", label: "Agree", icon: ThumbsUp },
  { id: "insight", label: "Good point", icon: Lightbulb },
  { id: "warm", label: "Warmth", icon: HeartHandshake },
  { id: "spark", label: "Felt it", icon: Flame },
];
export const threadReactionIds = threadReactions.map((r) => r.id) as unknown as readonly [
  string,
  ...string[]
];

export const threadConfig = {
  limits: {
    title: 120,
    body: 4000,
    reply: 2000,
  },
  /** Accounts younger than this (days) cannot post links in threads or replies. */
  newAccountNoLinksDays: 7,
  /** Random per-thread anonymous aliases: adjective + noun (+ optional number). */
  aliasAdjectives: [
    "Quiet", "Slow", "Walk", "Monsoon", "Paper", "Morning", "Hidden", "Gentle",
    "Sleepy", "Kind", "Wandering", "Honest", "Calm", "Curious",
  ],
  aliasNouns: [
    "Himal", "Peepal", "River", "Sparrow", "Lamp", "Notebook", "Hill",
    "Tea", "Path", "Meadow", "Breeze", "Lantern", "Stone", "Cloud",
  ],
} as const;

export function randomAlias(): string {
  const pick = <T,>(items: readonly T[]) =>
    items[Math.floor(Math.random() * items.length)]!;
  const suffix = Math.random() < 0.4 ? String(Math.floor(Math.random() * 90) + 10) : "";
  return `${pick(threadConfig.aliasAdjectives)}${pick(threadConfig.aliasNouns)}${suffix}`;
}
