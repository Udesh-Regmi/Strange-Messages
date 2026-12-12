"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { GuidedTour } from "@/components/intro/GuidedTour";
import Link from "next/link";
import type { User } from "next-auth";
import { useSession } from "next-auth/react";
import axios, { AxiosError } from "axios";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Coffee,
  Copy,
  Gift,
  Inbox,
  Loader2,
  RefreshCcw,
  Send,
  Sparkles,
  Users,
} from "lucide-react";

import MessageCard from "@/components/MessageCard";
import { SharePosterButton } from "@/components/share/SharePosterButton";
import { VisibilitySelector } from "@/components/wishes/VisibilitySelector";
import { normalizeVisibility } from "@/lib/wish";
import type { WishVisibility } from "@/types/wish";
import { CountUp } from "@/components/motion/CountUp";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import type { Message } from "@/model/User";
import type { ApiResponse } from "@/types/ApiResponse";
import { copy } from "@/config/copy";
import { navGroups, supportNavItem } from "@/config/site";
import { routes } from "@/config/site";
import { cn } from "@/lib/utils";

type WishData = {
  wishId: string;
  recipientName: string;
  date: string;
  image: string | null;
  visibility?: string;
  isHiddenByReports?: boolean;
  showRelationOnLink?: boolean;
  includeOccasionInPublic?: boolean;
  includePhotoInPublic?: boolean;
  senderDisplayMode?: string;
  songNote?: string;
  yearlyReminder?: boolean;
  lovesCount?: number;
  opensCount?: number;
  savesCount?: number;
};

type StatCardProps = {
  label: string;
  value: string | number;
  hint: string;
  icon: React.ElementType;
};

function StatCard({ label, value, hint, icon: Icon }: StatCardProps) {
  return (
    <div className="rounded-lg border border-border bg-card p-5 shadow-card">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
          {label}
        </span>
        <span className="grid size-9 place-items-center rounded-lg border border-border bg-surface-muted text-primary">
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      <p className="mt-4 text-3xl font-semibold tracking-tight">
        {typeof value === "number" ? <CountUp value={value} /> : value}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

function WishesList({
  wishes,
  isLoading,
  onRefresh,
  onVisibilityChange,
  onSharingChange,
}: {
  wishes: WishData[];
  isLoading: boolean;
  onRefresh: () => void;
  onVisibilityChange: (wishId: string, visibility: WishVisibility) => void;
  onSharingChange: (
    wishId: string,
    patch: Partial<Pick<WishData, "showRelationOnLink" | "includeOccasionInPublic" | "includePhotoInPublic" | "yearlyReminder">>
  ) => void;
}) {
  return (
    <Card className="rounded-lg border-border bg-card shadow-card">
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <div className="space-y-1">
          <CardTitle className="text-lg">{copy.dashboard.wishes.title}</CardTitle>
          <p className="text-xs text-muted-foreground">{copy.dashboard.wishes.body}</p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 rounded-md"
          onClick={onRefresh}
          disabled={isLoading}
          aria-label={copy.dashboard.wishes.refreshLabel}
        >
          <RefreshCcw className={cn("size-4", isLoading && "animate-spin")} />
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3">
              <Skeleton className="size-12 rounded-lg" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))
        ) : wishes.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-surface-muted px-4 py-8 text-center">
            <Gift className="mx-auto size-6 text-muted-foreground" aria-hidden />
            <p className="mt-2 text-sm text-muted-foreground">{copy.dashboard.wishes.empty}</p>
            <Button asChild size="sm" className="mt-3 rounded-md">
              <Link href={routes.wishCreate}>
                {copy.dashboard.wishes.createOne}
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </Button>
          </div>
        ) : (
          wishes.map((wish) => (
            <div
              key={wish.wishId}
              className="space-y-3 rounded-lg border border-border bg-background p-3"
            >
              <Link
                href={routes.wishLink(wish.wishId)}
                className="group flex items-center gap-3 rounded-md"
              >
                <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-surface-muted text-muted-foreground">
                  {wish.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={wish.image}
                      alt={wish.recipientName}
                      className="size-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <Gift className="size-5" aria-hidden />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{wish.recipientName}</span>
                  <span className="block text-xs text-muted-foreground">
                    {copy.dashboard.wishes.createdPrefix}{" "}
                    {new Date(wish.date).toLocaleDateString("en", {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </span>
                {wish.isHiddenByReports ? (
                  <Badge variant="outline" className="shrink-0 text-destructive">
                    {copy.wishVisibility.hiddenBadge}
                  </Badge>
                ) : null}
                <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </Link>

              <VisibilitySelector
                compact
                idPrefix={`dash-${wish.wishId}`}
                value={normalizeVisibility(wish.visibility)}
                onChange={(next) => onVisibilityChange(wish.wishId, next)}
              />

              <p className="text-caption text-muted-foreground">
                {copy.insights.opens}: {wish.opensCount ?? 0} · {copy.insights.loves}: {wish.lovesCount ?? 0} ·{" "}
                {copy.insights.saves}: {wish.savesCount ?? 0}
              </p>

              <div className="space-y-2 border-t border-border pt-3">
                <label className="flex items-center justify-between gap-3 text-xs text-foreground">
                  <span>Show relationship on the link page</span>
                  <Switch
                    checked={wish.showRelationOnLink !== false}
                    onCheckedChange={(v) => onSharingChange(wish.wishId, { showRelationOnLink: v })}
                    aria-label="Show relationship on the link page"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 text-xs text-foreground">
                  <span>Show occasion in the community feed</span>
                  <Switch
                    checked={wish.includeOccasionInPublic !== false}
                    onCheckedChange={(v) => onSharingChange(wish.wishId, { includeOccasionInPublic: v })}
                    aria-label="Show occasion in the community feed"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 text-xs text-foreground">
                  <span>Share photo in the community feed</span>
                  <Switch
                    checked={wish.includePhotoInPublic === true}
                    onCheckedChange={(v) => onSharingChange(wish.wishId, { includePhotoInPublic: v })}
                    aria-label="Share photo in the community feed"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 text-xs text-foreground">
                  <span>{copy.linkWish.yearlyReminder}</span>
                  <Switch
                    checked={wish.yearlyReminder === true}
                    onCheckedChange={(v) => onSharingChange(wish.wishId, { yearlyReminder: v })}
                    aria-label={copy.linkWish.yearlyReminder}
                  />
                </label>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { toast } = useToast();
  const { data: session } = useSession();
  const [messages, setMessages] = useState<Message[]>([]);
  const [wishData, setBirthdayData] = useState<WishData[]>([]);
  const [profileUrl, setProfileUrl] = useState<string | null>(null);
  const [acceptMessages, setAcceptMessages] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(true);
  const [isWishLoading, setIsWishLoading] = useState(true);
  const [isSwitchLoading, setIsSwitchLoading] = useState(false);
  const [showOnboardingBanner, setShowOnboardingBanner] = useState(false);

  const username = (session?.user as User | undefined)?.username;

  const loadMessages = useCallback(
    async (refresh = false) => {
      setIsLoadingMessages(true);
      try {
        const response = await axios.get<ApiResponse>("/api/get-messages");
        setMessages(response.data.messages || []);
        if (refresh) {
          toast({
            title: "Inbox refreshed",
            description: "You are looking at the latest messages.",
          });
        }
      } catch (error) {
        const axiosError = error as AxiosError<ApiResponse>;
        toast({
          title: "Could not load messages",
          description:
            axiosError.response?.data.message ||
            "Please refresh the page in a moment.",
          variant: "destructive",
        });
      } finally {
        setIsLoadingMessages(false);
      }
    },
    [toast]
  );

  const loadWishes = useCallback(async () => {
    if (!username) return;
    setIsWishLoading(true);
    try {
      const response = await axios.get<unknown>(`/api/wishid/${username}`);
      const rows = Array.isArray(response.data) ? response.data : [];
      setBirthdayData(
        rows.map((row) => {
          const wish = row as Record<string, unknown>;
          return {
            wishId: String(wish.wishId ?? ""),
            recipientName: String(wish.recipientName ?? "Someone special"),
            date: String(wish.createdAt ?? wish.date ?? new Date().toISOString()),
            image: Array.isArray(wish.imageUrls) && typeof wish.imageUrls[0] === "string" ? wish.imageUrls[0] : null,
            visibility: typeof wish.visibility === "string" ? wish.visibility : "unlisted",
            showRelationOnLink: wish.showRelationOnLink !== false,
            includeOccasionInPublic: wish.includeOccasionInPublic !== false,
            includePhotoInPublic: wish.includePhotoInPublic === true,
            senderDisplayMode: typeof wish.senderDisplayMode === "string" ? wish.senderDisplayMode : "named",
            songNote: typeof wish.songNote === "string" ? wish.songNote : undefined,
            yearlyReminder: wish.yearlyReminder === true,
            lovesCount: typeof wish.lovesCount === "number" ? wish.lovesCount : 0,
            opensCount: typeof wish.opensCount === "number" ? wish.opensCount : 0,
            savesCount: typeof wish.savesCount === "number" ? wish.savesCount : 0,
          } satisfies WishData;
        }).filter((w) => w.wishId)
      );
    } catch (error) {
      const status = (error as AxiosError)?.response?.status;
      if (status !== 404) {
        console.error("Error loading wishes", error);
      }
      setBirthdayData([]);
    } finally {
      setIsWishLoading(false);
    }
  }, [username]);

  const loadAcceptStatus = useCallback(async () => {
    try {
      const response = await axios.get<ApiResponse>("/api/accept-message");
      setAcceptMessages(Boolean(response.data.isAcceptingMessages));
    } catch (error) {
      const axiosError = error as AxiosError<ApiResponse>;
      toast({
        title: "Could not load inbox settings",
        description:
          axiosError.response?.data.message ||
          "Message acceptance status is unavailable right now.",
        variant: "destructive",
      });
    }
  }, [toast]);

  useEffect(() => {
    if (!session?.user) return;
    let cancelled = false;
    const checkVibe = async () => {
      try {
        const res = await fetch("/api/vibe-card/me");
        const data = await res.json().catch(() => null);
        if (!cancelled && res.ok && !data?.card) {
          if (!window.sessionStorage.getItem("onboarding-dismissed")) {
            setShowOnboardingBanner(true);
          }
        }
      } catch {
        // banner is optional
      }
    };
    void checkVibe();
    return () => {
      cancelled = true;
    };
  }, [session]);

  useEffect(() => {
    if (!session?.user || !username) return;

    setProfileUrl(
      `${window.location.protocol}//${window.location.host}/user/${username}`
    );
    void loadMessages();
    void loadAcceptStatus();
    void loadWishes();
  }, [session, username, loadMessages, loadAcceptStatus, loadWishes]);

  const handleSwitchChange = async () => {
    const nextValue = !acceptMessages;
    setIsSwitchLoading(true);
    try {
      const response = await axios.post<ApiResponse>("/api/accept-message", {
        acceptMessages: nextValue,
      });
      if (response.status === 200) {
        setAcceptMessages(nextValue);
        toast({ title: response.data.message });
      }
    } catch (error) {
      const axiosError = error as AxiosError<ApiResponse>;
      toast({
        title: "Could not update settings",
        description:
          axiosError.response?.data.message ||
          "Failed to change message acceptance status.",
        variant: "destructive",
      });
    } finally {
      setIsSwitchLoading(false);
    }
  };

  const handleWishVisibilityChange = async (
    wishId: string,
    visibility: WishVisibility
  ) => {
    const previous = wishData.find((w) => w.wishId === wishId)?.visibility;
    setBirthdayData((current) =>
      current.map((w) => (w.wishId === wishId ? { ...w, visibility } : w))
    );
    try {
      const response = await axios.patch(`/api/wishes/${wishId}/visibility`, { visibility });
      if (!response.data?.success) throw new Error(response.data?.message);
      toast({ title: copy.wishVisibility.saved });
    } catch {
      setBirthdayData((current) =>
        current.map((w) => (w.wishId === wishId ? { ...w, visibility: previous } : w))
      );
      toast({ title: copy.wishVisibility.saveFailed, variant: "destructive" });
    }
  };

  const handleWishSharingChange = async (
    wishId: string,
    patch: Partial<Pick<WishData, "showRelationOnLink" | "includeOccasionInPublic" | "includePhotoInPublic" | "yearlyReminder">>
  ) => {
    const previous = wishData.find((w) => w.wishId === wishId);
    if (!previous) return;
    setBirthdayData((current) =>
      current.map((w) => (w.wishId === wishId ? { ...w, ...patch } : w))
    );
    try {
      const response = await axios.patch(`/api/wishes/${wishId}/visibility`, {
        visibility: normalizeVisibility(previous.visibility),
        ...patch,
      });
      if (!response.data?.success) throw new Error(response.data?.message);
      toast({ title: copy.wishVisibility.saved });
      if (patch.yearlyReminder) toast({ title: copy.linkWish.yearlyReminderSet });
    } catch {
      setBirthdayData((current) =>
        current.map((w) => (w.wishId === wishId ? previous : w))
      );
      toast({ title: copy.wishVisibility.saveFailed, variant: "destructive" });
    }
  };

  const handleDeleteMessage = (messageId: string) => {
    setMessages((current) =>
      current.filter((message) => message._id.toString() !== messageId)
    );
  };

  const copyToClipboard = async () => {
    if (!profileUrl) return;
    try {
      await navigator.clipboard.writeText(profileUrl);
      toast({
        title: "Link copied",
        description: "Share it anywhere to collect anonymous messages.",
      });
    } catch {
      toast({
        title: "Could not copy",
        description: "Copy the link manually from the box.",
        variant: "destructive",
      });
    }
  };

  const initials = useMemo(
    () => (username?.charAt(0) ?? "U").toUpperCase(),
    [username]
  );

  if (!session?.user) {
    return (
      <div className="container-page flex min-h-[60vh] items-center justify-center py-16">
        <div className="max-w-md rounded-3xl border border-border/60 bg-card p-8 text-center shadow-sm">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand/10 text-brand">
            <Inbox className="size-6" />
          </span>
          <h1 className="mt-5 text-2xl font-semibold">Your inbox is waiting</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Sign in to see anonymous messages, manage your link and keep track
            of the wishes you have shared.
          </p>
          <div className="mt-6 flex justify-center gap-2">
            <Button asChild className="rounded-md">
              <Link href="/sign-in">Sign in</Link>
            </Button>
            <Button asChild variant="outline" className="rounded-md">
              <Link href="/sign-up">Create account</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-10 sm:py-14">
      <GuidedTour />
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <Badge variant="brand" className="rounded-full px-3 py-1">
            <Sparkles className="size-3" />
            Your space
          </Badge>
          <h1 className="text-balance font-display text-h1">
            Welcome back, {username}
          </h1>
          <p className="max-w-xl text-sm leading-6 text-muted-foreground">
            Here is everything people sent you, everything you created and one
            quiet link that makes it all possible.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="rounded-md">
            <Link href="/feed">
              <Users className="size-4" />
              Community feed
            </Link>
          </Button>
          <Button asChild className="rounded-md">
            <Link href="/wish" data-tour="create-wish">
              <Sparkles className="size-4" />
              New wish
            </Link>
          </Button>
        </div>
      </div>

      {showOnboardingBanner ? (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/5 px-5 py-4">
          <div>
            <p className="text-small font-semibold text-foreground">
              {copy.onboarding.title} — 3 quick steps
            </p>
            <p className="text-caption text-muted-foreground">{copy.onboarding.cardBody}</p>
          </div>
          <div className="flex gap-2">
            <Button asChild size="sm" className="rounded-md">
              <Link href={routes.onboarding}>{copy.onboarding.next}</Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="rounded-md text-muted-foreground"
              onClick={() => {
                setShowOnboardingBanner(false);
                try {
                  window.sessionStorage.setItem("onboarding-dismissed", "1");
                } catch {
                  // ignore
                }
              }}
            >
              {copy.onboarding.skip}
            </Button>
          </div>
        </div>
      ) : null}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={copy.dashboard.stats.inbox.label}
          value={messages.length}
          hint={copy.dashboard.stats.inbox.hint}
          icon={Inbox}
        />
        <StatCard
          label={copy.dashboard.stats.wishes.label}
          value={wishData.length}
          hint={copy.dashboard.stats.wishes.hint}
          icon={Gift}
        />
        <StatCard
          label={copy.dashboard.stats.inboxStatus.label}
          value={acceptMessages ? copy.dashboard.stats.open : copy.dashboard.stats.paused}
          hint={
            acceptMessages
              ? copy.dashboard.stats.accepting
              : copy.dashboard.stats.notAccepting
          }
          icon={Send}
        />
        <StatCard
          label={copy.dashboard.stats.profile.label}
          value={initials}
          hint={copy.dashboard.stats.profile.hint}
          icon={Sparkles}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.65fr_1fr]">
        <div className="space-y-6">
          <Card className="overflow-hidden rounded-lg border-border bg-card shadow-card">
            <CardContent className="p-6 sm:p-8">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-2">
                  <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
                    {copy.dashboard.linkCard.eyebrow}
                  </p>
                  <h2 className="font-display text-h2">
                    {copy.dashboard.linkCard.title}
                  </h2>
                  <p className="max-w-md text-sm leading-6 text-muted-foreground">
{copy.dashboard.linkCard.body}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-background p-2 shadow-card" data-tour="your-link">
                  <div className="flex items-center gap-2">
                    <input
                      readOnly
                      value={profileUrl ?? copy.dashboard.linkCard.preparing}
                      aria-label="Your anonymous message link"
                      className="w-full min-w-0 bg-transparent px-3 py-2 text-sm text-muted-foreground outline-none"
                    />
                    <Button
                      onClick={copyToClipboard}
                      disabled={!profileUrl}
                      className="rounded-xl"
                    >
                      <Copy className="size-4" />
                      {copy.dashboard.linkCard.copy}
                    </Button>
                    {profileUrl ? (
                      <SharePosterButton
                        url={profileUrl}
                        headline={username ? `@${username}` : "Send me a message"}
                        subline="Send me an anonymous message — no name needed."
                        filename="anonymous-link-poster.png"
                        label="Poster"
                      />
                    ) : null}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-border/60 bg-card shadow-sm">
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div className="space-y-1">
                <CardTitle className="text-lg">Anonymous inbox</CardTitle>
                <p className="text-xs text-muted-foreground">
                  {messages.length} message{messages.length === 1 ? "" : "s"} received
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="rounded-md"
                onClick={() => void loadMessages(true)}
                disabled={isLoadingMessages}
              >
                {isLoadingMessages ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <RefreshCcw className="size-3.5" />
                )}
                Refresh
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoadingMessages ? (
                Array.from({ length: 3 }).map((_, index) => (
                  <div
                    key={index}
                    className="space-y-3 rounded-2xl border border-border/60 p-5"
                  >
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                  </div>
                ))
              ) : messages.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border/70 bg-surface-muted/40 px-6 py-12 text-center">
                  <Inbox className="mx-auto size-7 text-muted-foreground" />
                  <h3 className="mt-3 text-base font-semibold">
                    No messages yet
                  </h3>
                  <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
                    Share your anonymous link and the first message will land
                    here. It gets better from there.
                  </p>
                  <Button
                    onClick={copyToClipboard}
                    className="mt-5 rounded-md"
                    disabled={!profileUrl}
                  >
                    <Copy className="size-4" />
                    Copy my link
                  </Button>
                </div>
              ) : (
                messages.map((message) => (
                  <MessageCard
                    key={message._id as unknown as string}
                    message={message}
                    onMessageDelete={handleDeleteMessage}
                  />
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="rounded-2xl border-border/60 bg-card shadow-sm">
            <CardHeader className="space-y-1">
              <CardTitle className="text-lg">Inbox settings</CardTitle>
              <p className="text-xs text-muted-foreground">
                Control whether new messages can arrive.
              </p>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between rounded-xl border border-border/60 bg-surface-muted/40 p-4">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium">Accept messages</p>
                  <p className="text-xs text-muted-foreground">
                    {acceptMessages
                      ? "Your inbox is open to everyone."
                      : "New messages are paused."}
                  </p>
                </div>
                <Switch
                  checked={acceptMessages}
                  onCheckedChange={handleSwitchChange}
                  disabled={isSwitchLoading}
                />
              </div>
            </CardContent>
          </Card>

          <WishesList
            wishes={wishData}
            isLoading={isWishLoading}
            onRefresh={loadWishes}
            onVisibilityChange={(wishId, visibility) =>
              void handleWishVisibilityChange(wishId, visibility)
            }
            onSharingChange={(wishId, patch) => void handleWishSharingChange(wishId, patch)}
          />

          <Card className="rounded-2xl border-border/60 bg-card shadow-sm">
            <CardHeader className="space-y-1">
              <CardTitle className="text-lg">Quick actions</CardTitle>
              <p className="text-xs text-muted-foreground">
                Keep the good things moving.
              </p>
            </CardHeader>
            <CardContent className="grid gap-2">
              {[
                ...navGroups[0].items.slice(0, 3),
                supportNavItem,
              ].map(({ href, label, icon: Icon, description }) => (
                <Link
                  key={href}
                  href={href}
                  className="group flex items-center gap-3 rounded-xl border border-transparent p-3 transition-colors hover:border-border/60 hover:bg-surface-muted/60"
                >
                  <span className="grid size-9 place-items-center rounded-xl bg-brand/10 text-brand">
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{label}</span>
                    <span className="block text-xs text-muted-foreground">
                      {description}
                    </span>
                  </span>
                  <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-brand" />
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
