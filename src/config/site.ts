import {
  Bell,
  Bookmark,
  BookOpenText,
  Gift,
  Heart,
  HeartHandshake,
  IdCard,
  Inbox,
  LayoutDashboard,
  MapPin,
  MessagesSquare,
  Settings2,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";

import { copy, names } from "@/config/copy";
import { routes } from "@/config/routes";

export { routes };
export { apiRoutes } from "@/config/routes";

/** Below this breakpoint the desktop groups collapse into the mobile sheet. */
export const navBreakpoint = "lg" as const;

export type NavItem = {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  description: string;
  requiresAuth?: boolean;
  requiresAge?: boolean;
  adminOnly?: boolean;
  featureFlag?: string;
  badgeKey?: "pendingRequests" | "unreadChats" | "unreadNotifications";
};

export type NavGroup = {
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
  items: NavItem[];
};

/** The whole navigation, grouped. Navbar, mobile sheet, footer and dashboard
 *  quick actions all render from this one config (Phase E). */
export const navGroups: NavGroup[] = [
  {
    id: "wishes",
    label: "Wishes",
    description: "Make and share wishes",
    icon: Gift,
    items: [
      { id: "create-wish", label: names.wish.create, href: routes.wishCreate, icon: Sparkles, description: "Create a wish: turn a feeling into a page someone opens.", requiresAuth: true },
      { id: "feed", label: names.wish.shared, href: routes.feed, icon: Users, description: "Shared wishes: wishes people chose to share, with no names." },
      { id: "my-wishes", label: names.wish.myWishes, href: routes.dashboard, icon: LayoutDashboard, description: "My wishes: wishes you made, and their controls.", requiresAuth: true },
      { id: "saved-wishes", label: "Saved wishes", href: routes.saved, icon: Bookmark, description: "Saved wishes: wishes you kept to revisit later.", requiresAuth: true },
      { id: "loved-by-me", label: "Loved by me", href: `${routes.saved}?tab=loved`, icon: Heart, description: "Saved wishes you loved, in one place.", requiresAuth: true },
    ],
  },
  {
    id: "community",
    label: "Community",
    description: "Talk, anonymously and kindly",
    icon: MessagesSquare,
    items: [
      { id: "threads", label: names.thread.plural, href: routes.threadList, icon: BookOpenText, description: names.thread.description },
      { id: "nearby", label: "Nearby chat", href: routes.nearby, icon: MapPin, description: names.chat.nearbyDescription, requiresAuth: true, requiresAge: true },
      { id: "ask-inbox", label: "Ask anonymously", href: routes.inbox, icon: Inbox, description: "Ask anonymously: questions people sent you.", requiresAuth: true },
    ],
  },
  {
    id: "connect",
    label: "Connect",
    description: "Meet people, at your pace",
    icon: UserPlus,
    items: [
      { id: "daily-picks", label: "People for you", href: `${routes.connections}?tab=suggestions`, icon: Sparkles, description: "People for you: a few suggestions each day.", requiresAuth: true, requiresAge: true },
      { id: "connections", label: "Connections", href: `${routes.connections}?tab=connected`, icon: Users, description: "Connections: people you both agreed to talk to.", requiresAuth: true, requiresAge: true },
      { id: "requests", label: "Requests", href: `${routes.connections}?tab=received`, icon: UserPlus, description: "Requests: people waiting for your answer.", requiresAuth: true, requiresAge: true, badgeKey: "pendingRequests" },
      { id: "chats", label: "Chat", href: `${routes.connections}?tab=connected`, icon: MessagesSquare, description: "Chat: your private conversations with connections.", requiresAuth: true, requiresAge: true, badgeKey: "unreadChats" },
      { id: "my-vibe-card", label: "My Vibe Card", href: routes.vibeCardEdit, icon: IdCard, description: "Vibe Card: how you appear to others, field by field.", requiresAuth: true },
    ],
  },
];

/** Account (avatar) menu groups, rendered with separators. */
export const accountMenuGroups: { id: string; label: string; items: NavItem[] }[] = [
  {
    id: "your-links",
    label: "Your links",
    items: [
      { id: "your-link", label: "Your link", href: routes.user(""), icon: Inbox, description: "Your anonymous message link", requiresAuth: true },
      { id: "my-vibe-page", label: "My Vibe Card page", href: routes.vibeProfile(""), icon: IdCard, description: "Your public Vibe Card", requiresAuth: true },
    ],
  },
  {
    id: "activity",
    label: "Activity",
    items: [
      { id: "inbox", label: "Inbox", href: routes.inbox, icon: Inbox, description: "Questions sent to you", requiresAuth: true },
      { id: "notifications", label: "Notifications", href: routes.notifications, icon: Bell, description: "Requests, answers and loves", requiresAuth: true, badgeKey: "unreadNotifications" },
      { id: "saved", label: "Saved", href: routes.saved, icon: Bookmark, description: "Everything you saved", requiresAuth: true },
    ],
  },
  {
    id: "preferences",
    label: "Preferences",
    items: [
      { id: "settings", label: "Settings", href: routes.settings, icon: LayoutDashboard, description: "Profile, privacy and data", requiresAuth: true },
    ],
  },
  {
    id: "trust",
    label: "Trust",
    items: [
      { id: "safety", label: "Safety", href: routes.safety, icon: ShieldCheck, description: "How we keep you safe" },
    ],
  },
  {
    id: "admin",
    label: "Admin",
    items: [
      { id: "admin-hub", label: "Admin control", href: "/admin", icon: ShieldCheck, description: "Admin control: reports, approvals and site settings", requiresAuth: true, adminOnly: true },
      { id: "admin-reports", label: "Reports", href: "/admin/reports", icon: ShieldCheck, description: "Review reported content", requiresAuth: true, adminOnly: true },
      { id: "admin-vibe-cards", label: "Vibe approvals", href: "/admin/vibe-cards", icon: IdCard, description: "Approve new Vibe Cards and photos before they go public", requiresAuth: true, adminOnly: true },
      { id: "admin-site-settings", label: "Site settings", href: "/admin/site-settings", icon: Settings2, description: "Website name, support number and QR code", requiresAuth: true, adminOnly: true },
    ],
  },
];

/** Support appears exactly once in the bar (far right). Footer may reuse it. */
export const supportNavItem: NavItem = {
  id: "support",
  label: "Support",
  href: routes.support,
  icon: HeartHandshake,
  description: "Buy us a coffee, keep it free",
};

/** Guest bar: Feed, Safety, then sign-in actions and Support last. */
export const guestNavItems: NavItem[] = [
  { id: "guest-feed", label: "Feed", href: routes.feed, icon: Users, description: "Community wishes" },
  { id: "guest-safety", label: "Safety", href: routes.safety, icon: ShieldCheck, description: "How we keep you safe" },
];

/** The user's own links, built from the app's existing routes (one helper). */
export function getUserLinks(user: { username?: string | null } | null | undefined) {
  const username = user?.username ?? "";
  return [
    { id: "anon-link", label: "Your anonymous link", href: username ? routes.user(username) : routes.dashboard, copyable: true },
    { id: "vibe-link", label: "My Vibe Card page", href: username ? routes.vibeProfile(username) : routes.vibeCardEdit, copyable: true },
  ];
}

export const siteConfig = {
  name: copy.brand.name,
  shortName: "Strange",
  tagline: "Say what you feel. Stay unknown.",
  description:
    "Anonymous messages and shareable wishes. Send feelings without revealing your identity.",
  url:
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.NEXTAUTH_URL ??
    "http://localhost:3000",
  nav: [
    { label: copy.nav.home, href: routes.home },
    { label: copy.nav.feed, href: routes.feed },
    { label: copy.nav.threads, href: routes.threadList },
    { label: copy.nav.connections, href: routes.connections },
    { label: copy.nav.wishSomeone, href: routes.wishCreate },
    { label: copy.nav.dashboard, href: routes.dashboard },
    { label: copy.nav.support, href: routes.support },
  ],
  socials: {
    email: "code.udesh@gmail.com",
    github: "https://github.com/Udesh-Regmi",
    linkedin: "https://www.linkedin.com/in/udesh-regmi/",
    instagram: "https://www.instagram.com/udeshregmi/",
  },
} as const;

export const donationConfig = {
  esewa: {
    accountName: process.env.NEXT_PUBLIC_ESEWA_NAME ?? "Udesh Regmi",
    accountId: process.env.NEXT_PUBLIC_ESEWA_ID ?? "98XXXXXXXX",
    qrImageUrl: process.env.NEXT_PUBLIC_ESEWA_QR_IMAGE ?? "",
    note:
      "Open your eSewa app, scan the QR and send any amount. Every contribution helps cover hosting and storage.",
  },
  suggestedAmounts: [100, 250, 500, 1000],
  impact: [
    {
      icon: Sparkles,
      title: "Keep it free",
      description: "Hosting, databases and email delivery stay online for everyone.",
    },
    {
      icon: Gift,
      title: "Better wishes",
      description: "New themes and galleries ship sooner with your support.",
    },
    {
      icon: HeartHandshake,
      title: "A kinder internet",
      description: "Support a small independent product built with care.",
    },
  ],
} as const;
