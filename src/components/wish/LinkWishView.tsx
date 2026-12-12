"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  ArrowRight,
  Check,
  Coffee,
  Copy,
  Gift,
  Heart,
  Share2,
  Trash2,
} from "lucide-react";

import { AskBox } from "@/components/anon/AskBox";
import { DownloadWishImageButton } from "@/components/wish/DownloadWishImageButton";
import { WishReplyBox } from "@/components/wish/WishReplyBox";
import { WishExperience, StaticWishContent } from "@/components/wish/WishExperience";
import { ErrorBoundary } from "@/components/site/ErrorBoundary";
import { GroupWishPanel } from "@/components/wish/GroupWishPanel";
import { Button } from "@/components/ui/button";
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
import { VisibilitySelector } from "@/components/wishes/VisibilitySelector";
import { getCelebrationPresetById } from "@/lib/celebration";
import { copy } from "@/config/copy";
import { routes } from "@/config/site";
import { useToast } from "@/hooks/use-toast";
import { calculateAge, formatWishDate } from "@/lib/wish";
import { cn } from "@/lib/utils";
import type { LinkWishView, WishVisibility } from "@/types/wish";

/**
 * Link view (/wish/[wishId]): "Made by {sender} for {recipient}",
 * full celebration, share block (copy + QR), and owner-only controls.
 */
export default function LinkWishView({
  wish,
  isOwner = false,
  qrCodeDataUrl,
  askBox,
  showReplyBox,
}: {
  wish: LinkWishView;
  isOwner?: boolean;
  qrCodeDataUrl?: string;
  askBox?: { toUserId: string; enabled: boolean; requireLogin: boolean };
  showReplyBox?: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { data: session } = useSession();
  const [copied, setCopied] = useState(false);
  const [visibility, setVisibility] = useState<WishVisibility>(wish.visibility);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const preset = getCelebrationPresetById(wish.celebrationPresetId);
  const age = calculateAge(wish.dateOfBirth);
  const images = wish.imageUrls ?? [];
  const cover = images[0];
  const isAuthed = Boolean(session?.user);
  const paragraphs = wish.description.split(/\n\s*\n/).filter(Boolean);
  const list = paragraphs.length > 0 ? paragraphs : [wish.description];
  const greeting = (
    <div className="space-y-2">
      <p className="eyebrow-label text-muted-foreground">
        {copy.linkWish.madeByFor(wish.senderDisplay, wish.recipientName)}
      </p>
      <h1 className="text-balance font-display text-h1 text-foreground">{wish.recipientName}</h1>
      {age !== null && (
        <p className="text-sm text-muted-foreground">{age} years of being wonderfully you.</p>
      )}
      {wish.relationship && (
        <p className="inline-flex items-center gap-1.5 text-small text-muted-foreground">
          <Heart className="size-3.5 text-primary" aria-hidden />
          {wish.relationship}
        </p>
      )}
      <p className="text-caption text-muted-foreground">{formatWishDate(wish.createdAt)}</p>
    </div>
  );
  const experiencePhoto = cover ? { src: cover, alt: `A memory for ${wish.recipientName}` } : undefined;

  const copyLink = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: `A wish for ${wish.recipientName}`,
          text: wish.description.slice(0, 120),
          url: window.location.href,
        });
        return;
      }
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Sharing can be cancelled by the user; no action needed.
    }
  };

  const changeVisibility = async (next: WishVisibility) => {
    setVisibility(next);
    try {
      const res = await fetch(`/api/wishes/${wish.wishId}/visibility`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visibility: next }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) throw new Error(data?.message ?? "Could not update.");
      toast({ title: "Visibility updated." });
    } catch (error) {
      toast({
        title: "Could not update visibility",
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
    }
  };

  const revealNow = async () => {
    try {
      const res = await fetch(`/api/wishes/${wish.wishId}/reveal`, { method: "POST" });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) throw new Error(data?.message ?? "Could not reveal.");
      setRevealed(true);
      toast({ title: copy.linkWish.revealSenderDone });
      router.refresh();
    } catch (error) {
      toast({
        title: "Could not reveal your name",
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
    }
  };

  const doDelete = async () => {
    try {
      const res = await fetch(`/api/wishes/${wish.wishId}`, { method: "DELETE" });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) throw new Error(data?.message ?? "Could not delete.");
      router.push(routes.feed);
      router.refresh();
    } catch (error) {
      toast({
        title: "Could not delete",
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="relative isolate min-h-screen overflow-hidden bg-background">
      <div className="container-page py-8 sm:py-12">
        <div className="mx-auto max-w-4xl">
          <div className="flex items-center justify-between gap-3">
            <Link
              href={routes.feed}
              className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-foreground shadow-card transition-colors hover:bg-surface-muted"
            >
              <Gift className="size-3.5" aria-hidden />
              {copy.wishView.moreWishes}
            </Link>
            <Button onClick={copyLink} size="sm" className="rounded-md">
              {copied ? (
                <>
                  <Check className="size-3.5" aria-hidden /> {copy.wishView.copied}
                </>
              ) : (
                <>
                  <Share2 className="size-3.5" aria-hidden /> {copy.wishView.share}
                </>
              )}
            </Button>
          </div>

          <div className="mt-8">
            <ErrorBoundary
              label="wish-experience-link"
              fallback={
                <div className="rounded-lg border border-border bg-card p-6 shadow-card sm:p-9">
                  <StaticWishContent greeting={greeting} paragraphs={list} photo={experiencePhoto} songNote={wish.songNote} />
                </div>
              }
            >
              <WishExperience
                preset={preset}
                seed={wish.wishId}
                paragraphs={list}
                greeting={greeting}
                photo={experiencePhoto}
                songNote={wish.songNote}
                onSettled={() => void fetch("/api/wish-reveals", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ audience: "link" }) }).catch(() => undefined)}
                actions={
                  <>
                    <Button type="button" variant="outline" className="rounded-md" onClick={copyLink}>
                      {copied ? <Check className="size-4" aria-hidden /> : <Share2 className="size-4" aria-hidden />}
                      {copied ? copy.wishView.copied : copy.wishView.share}
                    </Button>
                    <DownloadWishImageButton
                      wish={{
                        description: wish.description,
                        occassionLabel: wish.occassion ?? undefined,
                        imageUrls: wish.imageUrls,
                        celebrationPresetId: wish.celebrationPresetId,
                      }}
                      path={`/wish/${wish.wishId}`}
                    />
                    {showReplyBox ? (
                      <Button asChild variant="outline" className="rounded-md">
                        <a href="#wish-reply">{copy.wishReply.title}</a>
                      </Button>
                    ) : null}
                    <Button asChild variant="outline" className="rounded-md">
                      <Link href={routes.wishCreate}>
                        Make a wish too
                        <ArrowRight className="size-4" aria-hidden />
                      </Link>
                    </Button>
                  </>
                }
              />
            </ErrorBoundary>
          </div>

          {qrCodeDataUrl && (
            <div className="mt-6 flex items-center gap-4 rounded-lg border border-border bg-card p-4 shadow-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrCodeDataUrl} alt={copy.wishView.scanToOpen} className="size-20 rounded-md bg-white p-1" />
              <div className="min-w-0">
                <p className="text-small font-medium text-foreground">{copy.wishView.scanToOpen}</p>
                <Button type="button" variant="outline" size="sm" className="mt-2 rounded-md" onClick={copyLink}>
                  <Copy className="size-3.5" aria-hidden />
                  {copy.linkWish.copyLink}
                </Button>
              </div>
            </div>
          )}

          <GroupWishPanel wishId={wish.wishId} isOwner={isOwner} />

          {isOwner && (
            <section className="mt-6 rounded-lg border border-border bg-card p-6 shadow-card" aria-label={copy.linkWish.ownerControls}>
              <h2 className="font-display text-h3 text-foreground">{copy.linkWish.ownerControls}</h2>
              <div className="mt-4 space-y-4">
                <VisibilitySelector value={visibility} onChange={(next) => void changeVisibility(next)} />
                <p className="text-caption text-muted-foreground">{copy.linkWish.communityNote}</p>
                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                  <Button type="button" variant="outline" className="rounded-md" onClick={copyLink}>
                    <Copy className="size-4" aria-hidden />
                    {copy.linkWish.copyLink}
                  </Button>
                  <Button asChild variant="outline" className="rounded-md">
                    <Link href={routes.dashboard}>{copy.linkWish.editInDashboard}</Link>
                  </Button>
                  {wish.senderMode === "secret" && !revealed && (
                    <Button type="button" variant="outline" className="rounded-md" onClick={() => void revealNow()}>
                      {copy.linkWish.revealSender}
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    className="rounded-md text-destructive hover:text-destructive"
                    onClick={() => setDeleteOpen(true)}
                  >
                    <Trash2 className="size-4" aria-hidden />
                    {copy.linkWish.deleteWish}
                  </Button>
                </div>
              </div>
            </section>
          )}

          {showReplyBox ? (
            <div id="wish-reply" className="mx-auto mt-6 max-w-2xl scroll-mt-24">
              <WishReplyBox wishId={wish.wishId} />
            </div>
          ) : null}

          {askBox && isAuthed !== undefined ? (
            <div className="mx-auto mt-6 max-w-2xl">
              <AskBox
                toUserId={askBox.toUserId}
                enabled={askBox.enabled}
                requireLogin={askBox.requireLogin}
              />
            </div>
          ) : null}

          {images.length > 1 && (
            <section className="mt-6" aria-label="More photos">
              <div className="mb-3 flex items-center justify-between px-1">
                <h2 className="text-sm font-semibold text-foreground">More memories</h2>
                <span className="text-xs text-muted-foreground">{images.length} photos</span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {images.slice(1).map((url, index) => (
                  <div
                    key={url}
                    className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-card shadow-card"
                  >
                    <Image
                      src={url}
                      alt={`Memory ${index + 2} for ${wish.recipientName}`}
                      fill
                      sizes="(max-width: 640px) 50vw, 33vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Link
              href={routes.support}
              className="flex items-center gap-3 rounded-lg border border-border bg-card p-4 text-foreground shadow-card transition-colors hover:bg-surface-muted"
            >
              <span className="grid size-9 place-items-center rounded-lg bg-surface-muted text-primary">
                <Coffee className="size-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">Support the project</span>
                <span className="block text-xs text-muted-foreground">Keep wishes free for everyone</span>
              </span>
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href={routes.feed}
              className={cn(
                "flex items-center gap-3 rounded-lg border border-border bg-card p-4 text-foreground shadow-card transition-colors hover:bg-surface-muted"
              )}
            >
              <span className="grid size-9 place-items-center rounded-lg bg-surface-muted text-primary">
                <Gift className="size-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">Explore community wishes</span>
                <span className="block text-xs text-muted-foreground">See what other people are celebrating</span>
              </span>
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </div>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{copy.linkWish.deleteTitle}</AlertDialogTitle>
            <AlertDialogDescription>{copy.linkWish.deleteBody}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{copy.common.cancel}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void doDelete()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {copy.linkWish.deleteConfirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
