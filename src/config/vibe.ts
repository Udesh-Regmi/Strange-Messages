/** Vibe Card configuration: limits, options, prompts, reserved usernames. */

export const vibeConfig = {
  maxInterests: 8,
  usernameMinLength: 3,
  usernameMaxLength: 24,
  /** Lowercase letters, numbers, underscores. */
  usernamePattern: /^[a-z0-9_]+$/,
  reservedUsernames: [
    "admin", "support", "help", "api", "u", "me", "you", "settings", "dashboard",
    "feed", "safety", "thread", "threads", "nearby", "connections", "inbox", "login",
    "sign-in", "signup", "strange", "official", "moderator", "anonymous",
    "birthday", "wish", "coffee", "buy-me-coffee", "www", "root", "system",
  ] as const,
  ageRanges: ["18-24", "25-34", "35-44", "45+"] as const,
  lookingForOptions: [
    { id: "friends", label: "Friends" },
    { id: "chat", label: "Good conversation" },
    { id: "curious", label: "Just curious" },
    { id: "serious", label: "Something serious" },
  ] as const,
  photoModes: ["clear", "blurred", "hidden"] as const,
  fieldKeys: [
    "nickname",
    "ageRange",
    "area",
    "favoriteSong",
    "greenFlag",
    "promptAnswer",
    "lookingFor",
    "interests",
    "photo",
  ] as const,
  prompts: [
    { id: "sunday", text: "A perfect Sunday looks like…" },
    { id: "song-repeat", text: "A song on repeat this week is…" },
    { id: "small-joy", text: "A small thing that made me smile lately…" },
    { id: "chiya-coffee", text: "Chiya or coffee, and why?" },
    { id: "unpopular", text: "An unpopular opinion I stand by…" },
  ] as const,
  limits: {
    nickname: 40,
    favoriteSong: 80,
    greenFlag: 120,
    promptAnswer: 200,
  },
} as const;

export type VibeAgeRange = (typeof vibeConfig.ageRanges)[number];
export type VibeLookingFor = (typeof vibeConfig.lookingForOptions)[number]["id"];
export type VibePhotoMode = (typeof vibeConfig.photoModes)[number];
export type VibeFieldKey = (typeof vibeConfig.fieldKeys)[number];
export type VibePromptId = (typeof vibeConfig.prompts)[number]["id"];

export function isReservedUsername(username: string): boolean {
  return (vibeConfig.reservedUsernames as readonly string[]).includes(
    username.toLowerCase()
  );
}
