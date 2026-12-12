/**
 * Safety configuration — every limit, threshold, word list and mode lives here.
 * Feature code imports these values; it never hardcodes them.
 */

export const reportTargetTypes = [
  "user",
  "wish",
  "thread",
  "reply",
  "message",
  "question",
  "room_message",
] as const;
export type ReportTargetType = (typeof reportTargetTypes)[number];

/** One shared reason list for every ReportDialog in the app. */
export const reportReasons = [
  { id: "spam", label: "Spam or scam" },
  { id: "harassment", label: "Harassment or bullying" },
  { id: "hate", label: "Hate speech" },
  { id: "sexual", label: "Sexual content" },
  { id: "violence", label: "Violence or threats" },
  { id: "personal_info", label: "Shares private information" },
  { id: "unsafe_minor", label: "Involves someone under 18" },
  { id: "other", label: "Something else" },
] as const;
export type ReportReasonId = (typeof reportReasons)[number]["id"];
export const reportReasonIds = reportReasons.map((r) => r.id) as unknown as readonly ReportReasonId[];

export const reportStatuses = ["open", "reviewed", "actioned", "dismissed"] as const;
export type ReportStatus = (typeof reportStatuses)[number];

export const safetyConfig = {
  /** Distinct non-dismissed reports after which content is auto-hidden. */
  autoHideReportThreshold: 3,
  /** Admins: user.role === "admin" OR email listed here (env ADMIN_EMAILS, comma separated). */
  adminEmails: (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
  ageGate: {
    minAge: 18,
    requiredFor: ["connections", "nearby", "chat"] as const,
  },
  limits: {
    anonQuestion: 500,
    anonAnswer: 1000,
  },
  /** Named rate-limit policies: max requests per window (seconds), per key. */
  rateLimits: {
    sendMessage: { limit: 20, windowSeconds: 60, message: "You are sending messages too quickly. Please wait a moment." },
    createThread: { limit: 5, windowSeconds: 3600, message: "You have started many threads recently. Please wait a while." },
    createReply: { limit: 30, windowSeconds: 60, message: "You are replying too quickly. Please wait a moment." },
    askQuestion: { limit: 5, windowSeconds: 86400, message: "You have asked this person many questions today. Please wait until tomorrow." },
    connectionRequest: { limit: 10, windowSeconds: 86400, message: "You have sent many requests today. Please wait until tomorrow." },
    report: { limit: 20, windowSeconds: 3600, message: "You have reported a lot recently. Please wait a while." },
    roomMessage: { limit: 30, windowSeconds: 60, message: "You are sending messages too quickly in this room." },
    login: { limit: 10, windowSeconds: 60, message: "Too many sign-in attempts. Please wait a minute." },
    love: { limit: 60, windowSeconds: 60, message: "You are loving wishes too quickly. Please wait a moment." },
  } as const,
  wordFilter: {
    /** Per-feature handling mode. */
    modes: {
      anonQuestion: "mask",
      thread: "mask",
      reply: "mask",
      chat: "mask",
      roomMessage: "mask",
      wish: "flag",
      report: "mask",
    } as const,
    /** In anonymous spaces, mask phone numbers and emails instead of showing them. */
    maskContactInfoInAnonymous: true,
    maxLinksBeforeFlag: 2,
    /** Repeated-word / repeated-character spam detection. */
    maxRepeatedWord: 5,
    maxRepeatedChar: 6,
    /**
     * Basic blocked words: common English profanity, plus common Nepali
     * romanized words. This is a floor, not a complete list — reporting
     * and moderation sit on top of it.
     */
    blockedWords: [
      "fuck", "fucking", "shit", "bitch", "asshole", "bastard", "dick", "pussy",
      "whore", "slut", "nigger", "rape", "porn", "sex", "xxx",
      "chutiya", "bhenchod", "madarchod", "randi", "lando", "gand", "boob",
      "hanchu", "khate",
    ] as const,
  },
} as const;

export type RateLimitPolicyName = keyof typeof safetyConfig.rateLimits;
export type WordFilterFeature = keyof typeof safetyConfig.wordFilter.modes;
export type WordFilterMode = "block" | "mask" | "flag";

export function isAdminIdentity(email?: string | null, role?: string | null): boolean {
  if (role === "admin") return true;
  if (!email) return false;
  return safetyConfig.adminEmails.includes(email.toLowerCase());
}
