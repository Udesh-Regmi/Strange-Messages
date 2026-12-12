import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircleQuestion, UserRoundX } from "lucide-react";

import { AskBox } from "@/components/anon/AskBox";
import { ReportDialog } from "@/components/safety/ReportDialog";
import { BookmarkButton } from "@/components/saved/BookmarkButton";
import { ShareLinkButton } from "@/components/share/ShareLinkButton";
import { SharePosterButton } from "@/components/share/SharePosterButton";
import { VibeCard } from "@/components/vibe/VibeCard";
import { Button } from "@/components/ui/button";
import { copy } from "@/config/copy";
import { routes } from "@/config/site";
import {
  getAskSettings,
} from "@/modules/anon-question/anon-question.service";
import { getPublicAnswersFor } from "@/modules/anon-question/anon-question.service";
import { getCurrentUserId } from "@/modules/safety/session";
import {
  getPublicVibeCard,
  getVibeCardOwnerId,
} from "@/modules/vibe-card/vibe-card.service";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { username } = await params;
  const viewerId = await getCurrentUserId();
  const card = await getPublicVibeCard(username, viewerId);
  if (!card) {
    return { title: "Vibe Card — Strange Messages", robots: { index: false, follow: false } };
  }
  const name = card.nickname || (card.hideUsername ? "Anonymous" : card.username);
  return {
    title: card.hideUsername ? `${name} — Strange Messages` : `${name} (@${card.username}) — Strange Messages`,
    description: card.greenFlag ?? card.favoriteSong ?? `Vibe Card of ${name} on Strange Messages.`,
    openGraph: {
      title: `${name} — Vibe Card`,
      description: card.greenFlag ?? "Say hello on Strange Messages.",
    },
  };
}

export default async function PublicVibePage({ params }: PageProps) {
  const { username } = await params;
  const viewerId = await getCurrentUserId();
  const card = await getPublicVibeCard(username, viewerId);

  if (!card) {
    return (
      <div className="container-page flex min-h-[50vh] items-center justify-center py-16">
        <div className="max-w-md rounded-lg border border-border bg-card p-8 text-center shadow-card">
          <span className="mx-auto grid size-14 place-items-center rounded-lg bg-surface-muted text-muted-foreground">
            <UserRoundX className="size-6" aria-hidden />
          </span>
          <h1 className="mt-5 font-display text-h2 text-foreground">
            {copy.vibeCard.publicNotFoundTitle}
          </h1>
          <p className="mt-2 text-small leading-6 text-muted-foreground">
            {copy.vibeCard.publicNotFoundBody}
          </p>
          <Button asChild className="mt-6 rounded-md">
            <Link href={routes.home}>Home</Link>
          </Button>
        </div>
      </div>
    );
  }

  const ownerId = await getVibeCardOwnerId(card.username);
  const isOwner = Boolean(viewerId) && viewerId === ownerId;
  const askSettings = ownerId ? await getAskSettings(ownerId) : null;
  const publicAnswers = ownerId ? await getPublicAnswersFor(ownerId) : [];

  return (
    <div className="container-page max-w-2xl py-10 sm:py-14">
      <div className="space-y-6">
        <VibeCard card={card} size="lg" />

        <div className="flex flex-wrap items-center gap-2">
          <ShareLinkButton />
          <SharePosterButton
            headline={card.hideUsername ? (card.nickname ?? "Anonymous") : `@${card.username}`}
            subline="Send me an anonymous message — no name needed."
            path={`/u/${card.username}`}
            filename="vibe-card-poster.png"
            label="Save poster"
          />
          {ownerId ? (
            <BookmarkButton targetType="vibe" targetId={card.username} />
          ) : null}
          {ownerId && !isOwner ? (
            <ReportDialog targetType="user" targetId={ownerId} />
          ) : null}
          {isOwner ? (
            <Button asChild variant="outline" className="rounded-md">
              <Link href={routes.vibeCardEdit}>Edit my card</Link>
            </Button>
          ) : null}
        </div>

        {publicAnswers.length > 0 ? (
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 font-display text-h2 text-foreground">
              <MessageCircleQuestion className="size-5 text-primary" aria-hidden />
              {copy.vibeCard.questionsTitle}
            </h2>
            {publicAnswers.map((qa) => (
              <div
                key={qa.id}
                className="rounded-lg border border-border bg-card p-5 shadow-card"
              >
                <p className="whitespace-pre-wrap text-small leading-6 text-foreground">{qa.text}</p>
                {qa.answer ? (
                  <p className="mt-3 whitespace-pre-wrap border-t border-border pt-3 text-small leading-6 text-muted-foreground">
                    {qa.answer}
                  </p>
                ) : null}
              </div>
            ))}
          </section>
        ) : null}

        {ownerId ? (
          <AskBox
            toUserId={ownerId}
            enabled={askSettings?.enabled ?? true}
            requireLogin={askSettings?.requireLogin ?? false}
          />
        ) : null}
      </div>
    </div>
  );
}
