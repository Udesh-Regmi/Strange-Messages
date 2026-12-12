"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { Download, Loader2, Settings as SettingsIcon, Trash2, LifeBuoy } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { copy } from "@/config/copy";
import { introFeatureIds, introSeenKey } from "@/config/intros";
import { persistSeen } from "@/components/intro/FeatureIntro";
import { routes } from "@/config/site";
import { useToast } from "@/hooks/use-toast";
import { useSafetyActions } from "@/hooks/useSafetyActions";
import type { NotificationPrefs } from "@/modules/notification/notification.service";
import type { VibeCardRaw } from "@/lib/vibe";

type BlockedEntry = { userId: string; createdAt: string; card: { username: string; nickname?: string } | null };
type MuteEntry = { targetType: string; targetId: string; expiresAt: string | null };

export default function SettingsPage() {
  const { status } = useSession();
  const { toast } = useToast();
  const { unblockUser, unmuteTarget } = useSafetyActions();
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [allowQuestions, setAllowQuestions] = useState(true);
  const [requireLogin, setRequireLogin] = useState(false);
  const [policy, setPolicy] = useState<"everyone" | "shared" | "nobody">("everyone");
  const [prefs, setPrefs] = useState<NotificationPrefs>({});
  const [cardVisibility, setCardVisibility] = useState<"public" | "private">("public");
  const [rawCard, setRawCard] = useState<VibeCardRaw | null>(null);
  const [blocked, setBlocked] = useState<BlockedEntry[]>([]);
  const [mutes, setMutes] = useState<MuteEntry[]>([]);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const showTipsAgain = () => {
    const keys = ["tour:guided", ...introFeatureIds.map((id) => introSeenKey(id))];
    for (const key of keys) {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // ignore
      }
      persistSeen(key, false);
    }
    toast({ title: copy.tourHelp.shownAgainTitle, description: copy.tourHelp.shownAgainBody });
  };

  const load = useCallback(async () => {
    try {
      const [settingsRes, cardRes, blockedRes, muteRes] = await Promise.all([
        fetch("/api/me/settings"),
        fetch("/api/vibe-card/me"),
        fetch("/api/connections/blocked"),
        fetch("/api/safety/mute"),
      ]);
      const [settings, card, blockedData, muteData] = await Promise.all([
        settingsRes.json().catch(() => null),
        cardRes.json().catch(() => null),
        blockedRes.json().catch(() => null),
        muteRes.json().catch(() => null),
      ]);
      if (settings?.settings) {
        setName(settings.settings.name ?? "");
        setAllowQuestions(settings.settings.allowAnonQuestions ?? true);
        setRequireLogin(settings.settings.anonRequireLogin ?? false);
        setPolicy(settings.settings.connectionRequestPolicy ?? "everyone");
        setPrefs(settings.settings.notificationPrefs ?? {});
      }
      if (card?.card) {
        setRawCard(card.card);
        setCardVisibility(card.card.visibility ?? "public");
      }
      if (blockedData?.success) setBlocked(blockedData.blocked ?? []);
      if (muteData?.success) setMutes(muteData.mutes ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === "authenticated") void load();
    else if (status !== "loading") setLoading(false);
  }, [status, load]);

  const patchSettings = async (body: Record<string, unknown>, successTitle?: string) => {
    setSaving(true);
    try {
      const response = await fetch("/api/me/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) throw new Error(data?.message);
      if (successTitle) toast({ title: successTitle });
    } catch (error) {
      toast({
        title: "Could not save",
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const saveCardVisibility = async (visibility: "public" | "private") => {
    setCardVisibility(visibility);
    if (!rawCard) return;
    try {
      const response = await fetch("/api/vibe-card/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...rawCard, visibility, interests: rawCard.interests ?? [] }),
      });
      if (!response.ok) throw new Error("failed");
      toast({ title: copy.settings.profileSaved });
    } catch {
      toast({ title: "Could not save", variant: "destructive" });
    }
  };

  const deleteAccount = async () => {
    setDeleting(true);
    try {
      const response = await fetch("/api/me/delete-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true }),
      });
      if (!response.ok) throw new Error("failed");
      toast({ title: copy.settings.deleted });
      await signOut({ callbackUrl: "/" });
    } catch {
      toast({ title: "Could not delete your account. Please try again.", variant: "destructive" });
      setDeleting(false);
    }
  };

  if (status !== "authenticated") {
    return (
      <div className="container-page flex min-h-[60vh] items-center justify-center py-16">
        <div className="max-w-md rounded-lg border border-border bg-card p-8 text-center shadow-card">
          <h1 className="font-display text-h2 text-foreground">{copy.settings.title}</h1>
          <p className="mt-2 text-small text-muted-foreground">{copy.wishForm.signInBody}</p>
          <Button asChild className="mt-6 rounded-md">
            <Link href={routes.signIn}>{copy.common.signIn}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page max-w-3xl py-10 sm:py-14">
      <div className="space-y-3">
        <Badge variant="brand" className="rounded-full px-3 py-1">
          <SettingsIcon className="size-3" aria-hidden />
          {copy.settings.title}
        </Badge>
        <h1 className="font-display text-h1">{copy.settings.title}</h1>
      </div>

      {loading ? (
        <div className="mt-10 space-y-4">
          <Skeleton className="h-40 rounded-lg" />
          <Skeleton className="h-40 rounded-lg" />
        </div>
      ) : (
        <div className="mt-10 space-y-6">
          <Section title={copy.settings.profile}>
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-48 flex-1 space-y-2">
                <Label htmlFor="settings-name">{copy.settings.nameLabel}</Label>
                <Input
                  id="settings-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={60}
                />
              </div>
              <Button
                type="button"
                className="rounded-md"
                disabled={saving}
                onClick={() => void patchSettings({ name: name.trim() || undefined }, copy.settings.profileSaved)}
              >
                {copy.settings.saveProfile}
              </Button>
            </div>
          </Section>

          <Section title={copy.settings.vibeCard} body={copy.settings.vibeCardBody}>
            <div className="flex flex-wrap items-center gap-3">
              <Button asChild variant="outline" className="rounded-md">
                <Link href={routes.vibeCardEdit}>{copy.settings.editVibeCard}</Link>
              </Button>
              <label className="inline-flex items-center gap-2 text-small text-muted-foreground">
                {copy.settings.cardVisibility}
                <select
                  value={cardVisibility}
                  onChange={(e) => void saveCardVisibility(e.target.value as "public" | "private")}
                  className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={copy.settings.cardVisibility}
                >
                  <option value="public">{copy.settings.public}</option>
                  <option value="private">{copy.settings.private}</option>
                </select>
              </label>
            </div>
          </Section>

          <Section title={copy.settings.ask}>
            <ToggleRow
              label={copy.settings.allowQuestions}
              checked={allowQuestions}
              onCheckedChange={(v) => {
                setAllowQuestions(v);
                void patchSettings({ allowAnonQuestions: v });
              }}
            />
            <ToggleRow
              label={copy.settings.requireLogin}
              checked={requireLogin}
              disabled={!allowQuestions}
              onCheckedChange={(v) => {
                setRequireLogin(v);
                void patchSettings({ anonRequireLogin: v });
              }}
            />
          </Section>

          <Section title={copy.settings.whoCanRequest}>
            <div className="grid gap-2 sm:grid-cols-3">
              {(Object.keys(copy.settings.policies) as (keyof typeof copy.settings.policies)[]).map(
                (key) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={policy === key}
                    onClick={() => {
                      setPolicy(key);
                      void patchSettings({ connectionRequestPolicy: key });
                    }}
                    className={
                      policy === key
                        ? "rounded-lg border border-primary/50 bg-primary/10 px-3 py-2.5 text-small font-medium text-primary"
                        : "rounded-lg border border-border px-3 py-2.5 text-small font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                    }
                  >
                    {copy.settings.policies[key]}
                  </button>
                )
              )}
            </div>
          </Section>

          <Section title={copy.settings.notificationsTitle}>
            {(
              [
                ["questions", copy.settings.notif.questions],
                ["replies", copy.settings.notif.replies],
                ["connections", copy.settings.notif.connections],
              ] as const
            ).map(([key, label]) => (
              <ToggleRow
                key={key}
                label={label}
                checked={prefs[key] !== false}
                onCheckedChange={(v) => {
                  const next = { ...prefs, [key]: v };
                  setPrefs(next);
                  void patchSettings({ notificationPrefs: next });
                }}
              />
            ))}
          </Section>

          <Section title={copy.settings.blockedTitle}>
            {blocked.length === 0 ? (
              <p className="text-small text-muted-foreground">{copy.settings.blockedEmpty}</p>
            ) : (
              <div className="space-y-2">
                {blocked.map((entry) => (
                  <div
                    key={entry.userId}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border px-4 py-3"
                  >
                    <span className="truncate text-small font-medium text-foreground">
                      {entry.card?.nickname || entry.card?.username || "Blocked user"}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-md"
                      onClick={async () => {
                        if (await unblockUser(entry.userId)) void load();
                      }}
                    >
                      {copy.settings.unblock}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section title={copy.settings.mutedTitle}>
            {mutes.length === 0 ? (
              <p className="text-small text-muted-foreground">{copy.settings.mutedEmpty}</p>
            ) : (
              <div className="space-y-2">
                {mutes.map((mute) => (
                  <div
                    key={`${mute.targetType}:${mute.targetId}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border px-4 py-3"
                  >
                    <span className="truncate text-small text-muted-foreground">
                      {mute.targetType}: {mute.targetId.split(":").pop()}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-md"
                      onClick={async () => {
                        if (
                          await unmuteTarget(
                            mute.targetType as "user" | "wish" | "thread" | "room" | "connection",
                            mute.targetId
                          )
                        )
                          void load();
                      }}
                    >
                      {copy.settings.unmute}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section title={copy.tourHelp.showAgain} body={copy.tourHelp.shownAgainBody}>
            <Button type="button" variant="outline" className="rounded-md" onClick={showTipsAgain}>
              <LifeBuoy className="size-4" aria-hidden />
              {copy.tourHelp.showAgain}
            </Button>
          </Section>

          <Section title={copy.settings.dataTitle} body={copy.settings.exportBody}>
            <Button asChild variant="outline" className="rounded-md">
              <a href="/api/me/export" download>
                <Download className="size-4" aria-hidden />
                {copy.settings.export}
              </a>
            </Button>
          </Section>

          <section className="rounded-lg border border-destructive/30 bg-card p-6 shadow-card">
            <h2 className="font-display text-h3 text-destructive">{copy.settings.dangerTitle}</h2>
            <p className="mt-2 text-small leading-6 text-muted-foreground">
              {copy.settings.dangerBody}
            </p>
            <Button
              type="button"
              variant="destructive"
              className="mt-4 rounded-md"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="size-4" aria-hidden />
              {copy.settings.deleteAccount}
            </Button>
          </section>
        </div>
      )}

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent className="rounded-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>{copy.settings.deleteConfirmTitle}</AlertDialogTitle>
            <AlertDialogDescription>{copy.settings.deleteConfirmBody}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{copy.common.cancel}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void deleteAccount()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : null}
              {copy.settings.deleteConfirmAction}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Section({
  title,
  body,
  children,
}: {
  title: string;
  body?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-6 shadow-card">
      <div>
        <h2 className="font-display text-h3 text-foreground">{title}</h2>
        {body ? <p className="mt-1 text-small text-muted-foreground">{body}</p> : null}
      </div>
      {children}
    </section>
  );
}

function ToggleRow({
  label,
  checked,
  onCheckedChange,
  disabled = false,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border bg-surface-muted px-4 py-3">
      <span className="text-small font-medium text-foreground">{label}</span>
      <Switch checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} aria-label={label} />
    </div>
  );
}
