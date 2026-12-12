import { copy } from "@/config/copy";

/**
 * Single control for SEO: site name, base URL, default OG image, handles,
 * and per-page title/description/keywords/index entries.
 * Pages never write metadata by hand — they call buildMetadata (lib/seo).
 */
export const seoConfig = {
  siteName: copy.brand.name,
  /** Rendered default title (root layout default, before the %s template). */
  defaultTitle: "Strange Messages: anonymous messages and wishes",
  defaultDescription:
    "Send honest anonymous messages and shareable wishes. No sender identity shown, private by default, kind by design.",
  baseUrl: (
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.NEXTAUTH_URL ??
    "http://localhost:3000"
  ).replace(/\/$/, ""),
  defaultOgImage: "/opengraph-image",
  twitterHandle: process.env.NEXT_PUBLIC_TWITTER_HANDLE ?? "",
  creatorHandle: process.env.NEXT_PUBLIC_TWITTER_HANDLE ?? "",
  keywords: ["anonymous messaging", "wish", "anonymous wishes", "kind messages", "Nepal"],
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION ?? "",
    yandex: process.env.NEXT_PUBLIC_YANDEX_VERIFICATION ?? "",
    bing: process.env.NEXT_PUBLIC_BING_VERIFICATION ?? "",
  },
} as const;

/** Non-production environments force noindex everywhere (robots + metadata). */
export function isProductionEnv(): boolean {
  return (process.env.APP_ENV ?? process.env.NODE_ENV ?? "development") === "production";
}

export type PageSeoEntry = {
  /** Core title (root template appends " | Strange Messages"). Keep total 30–60 chars. */
  title: string;
  /** 70–160 chars. */
  description: string;
  keywords?: string[];
  index: boolean;
};

/** Per-page entries keyed by route template. Dynamic pages pass overrides to buildMetadata. */
export const pageSeo: Record<string, PageSeoEntry> = {
  home: {
    title: "Anonymous messages and wishes",
    description:
      "Send honest anonymous messages and shareable wishes. No sender identity shown, private by default, kind by design.",
    keywords: ["anonymous messaging", "anonymous wishes", "honest messages"],
    index: true,
  },
  feed: {
    title: "Shared wishes from the community",
    description:
      "Browse wishes people chose to share with the community. No names, no relationship — just kind messages worth opening.",
    index: false,
  },
  threadList: {
    title: "Threads: open talk with the community",
    description:
      "Threads are open conversations by topic. Post with your nickname or a fresh alias, reply kindly, and stay in control.",
    index: true,
  },
  safety: {
    title: "How we keep this space safe",
    description:
      "How blocking, reporting and muting work, what we store, and how anonymous stays kind on Strange Messages.",
    index: true,
  },
  help: {
    title: "Help: how everything works",
    description:
      "Plain explanations for wishes, threads, nearby chat, connections, your Vibe Card and anonymous questions.",
    index: true,
  },
  wishCreate: {
    title: "Create a wish",
    description: "Create a wish page with a guided flow, preview the celebration, then share one link.",
    index: false,
  },
  wishLink: {
    title: "A wish made for you",
    description: "Open your wish to see the celebration made for you.",
    index: false,
  },
  dashboard: {
    title: "Your dashboard",
    description: "Your inbox, wishes and anonymous link in one calm place.",
    index: false,
  },
  settings: {
    title: "Settings",
    description: "Profile, privacy switches, blocked people and your data.",
    index: false,
  },
  connections: {
    title: "Connections and people for you",
    description: "A few suggestions each day, and chats that start only when both sides agree.",
    index: false,
  },
  nearby: {
    title: "Nearby chat by area",
    description: "Anonymous rooms by city or area — never your exact location, gone after a day.",
    index: false,
  },
  inbox: {
    title: "Anonymous questions inbox",
    description: "Questions people sent you, without ever showing their name.",
    index: false,
  },
  saved: {
    title: "Saved wishes and threads",
    description: "Everything you chose to keep, in one quiet place.",
    index: false,
  },
  notifications: {
    title: "Notifications",
    description: "Requests, answers, replies and loves — all in one list.",
    index: false,
  },
  onboarding: {
    title: "Welcome to Strange Messages",
    description: "Three quick steps to set up your card and interests.",
    index: false,
  },
  vibeCardEdit: {
    title: "Your Vibe Card editor",
    description: "Control exactly how people meet you, field by field.",
    index: false,
  },
  support: {
    title: "Support the project",
    description: "Help keep anonymous messages and wishes free for everyone, with a small eSewa thank-you.",
    index: true,
  },
  signIn: {
    title: "Sign in to your account securely",
    description: "Sign in to read your anonymous messages, wishes and questions in one calm, private place.",
    index: false,
  },
  signUp: {
    title: "Create your free account today",
    description: "Create an account to get your anonymous link, wish pages and a calmer inbox.",
    index: false,
  },
  adminReports: {
    title: "Reports review queue",
    description: "Review reported wishes, threads and messages, then hide, restore or dismiss them from one queue.",
    index: false,
  },
} as const;
