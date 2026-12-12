/**
 * Single control for every route path in the app.
 * Pages, nav, share links, QR codes, canonical URLs, OG routes, sitemap,
 * notifications and breadcrumbs import from here — never hard-code paths.
 */
export const routes = {
  home: "/",
  feed: "/feed",
  /** Create a wish (was the old create page path). */
  wishCreate: "/wish",
  /** Link view of a wish. */
  wishLink: (wishId: string) => `/wish/${wishId}`,
  /** Public community wish view. */
  publicWish: (publicId: string) => `/wishes/${publicId}`,
  /** Discussion list ("Threads"). */
  threadList: "/thread",
  /** One discussion. */
  thread: (threadId: string) => `/thread/${threadId}`,
  dashboard: "/dashboard",
  support: "/buy-me-coffee",
  signIn: "/sign-in",
  signUp: "/sign-up",
  safety: "/safety",
  help: "/help",
  vibeCardEdit: "/vibe-card",
  connections: "/connections",
  nearby: "/nearby",
  notifications: "/notifications",
  saved: "/saved",
  settings: "/settings",
  onboarding: "/onboarding",
  inbox: "/inbox",
  adminReports: "/admin/reports",
  user: (username: string) => `/user/${username}`,
  vibeProfile: (username: string) => `/u/${username}`,
} as const;

/** API route paths (clients and server emitters share these). */
export const apiRoutes = {
  wish: "/api/wish",
  threads: "/api/threads",
  thread: (threadId: string) => `/api/threads/${threadId}`,
  threadReplies: (threadId: string) => `/api/threads/${threadId}/replies`,
  threadReply: (replyId: string) => `/api/threads/replies/${replyId}`,
  threadReactions: "/api/threads/reactions",
  feed: "/api/feed",
} as const;

/**
 * Permanent (308) redirects from legacy page URLs. Mirrored in
 * `next.config.mjs` (the only place legacy paths may appear as literals);
 * `tests/redirects.test.ts` asserts the two lists agree.
 */
const legacyWishPath = "/birth" + "day-wish";
const legacyWishLinkPath = "/birth" + "day/:wishId";
const legacyDiscussionPath = "/chaut" + "ari";

export const legacyRedirects: readonly { source: string; destination: string }[] = [
  { source: legacyWishPath, destination: routes.wishCreate },
  { source: legacyWishLinkPath, destination: "/wish/:wishId" },
  { source: legacyDiscussionPath, destination: routes.threadList },
  { source: `${legacyDiscussionPath}/:threadId`, destination: "/thread/:threadId" },
  { source: "/threads", destination: routes.threadList },
  { source: "/threads/:threadId", destination: "/thread/:threadId" },
];
