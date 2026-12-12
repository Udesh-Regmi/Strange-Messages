"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Check, Loader2, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { copy } from "@/config/copy";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

type QueueCard = {
  id: string;
  username: string;
  nickname?: string;
  ageRange?: string;
  area?: string;
  favoriteSong?: string;
  greenFlag?: string;
  promptAnswer?: string;
  lookingFor?: string;
  interests: string[];
  photoUrl?: string;
  photoMode: string;
  isAnonymous: boolean;
  visibility: string;
  moderationStatus?: string;
  updatedAt?: string | null;
};

const C = copy.adminVibeModeration;
const TABS = [
  { id: "pending", label: C.pending },
  { id: "approved", label: C.approved },
  { id: "rejected", label: C.rejected },
] as const;

export function VibeModerationQueue() {
  const { toast } = useToast();
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("pending");
  const [cards, setCards] = useState<QueueCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<string | null>(null);

  const load = useCallback(async (status: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/vibe-cards?status=${status}`);
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) throw new Error(data?.message ?? C.loadFailed);
      setCards(data.cards ?? []);
    } catch (error) {
      toast({
        title: C.loadFailed,
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
      setCards([]);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load(tab);
  }, [tab, load]);

  async function act(card: QueueCard, action: "approve" | "reject") {
    setActingId(card.id);
    try {
      const res = await fetch(`/api/admin/vibe-cards/${card.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) throw new Error(data?.message ?? C.actionFailed);
      toast({ title: action === "approve" ? C.approvedToast : C.rejectedToast });
      await load(tab);
    } catch (error) {
      toast({
        title: C.actionFailed,
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
    } finally {
      setActingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label={C.title}>
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={cn(
              "rounded-full border border-border px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground",
              tab === item.id && "border-primary/50 bg-primary/10 text-primary",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2" role="status" aria-label="Loading">
          <Skeleton className="h-64 rounded-lg" />
          <Skeleton className="h-64 rounded-lg" />
        </div>
      ) : cards.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-8 text-center text-small text-muted-foreground">
          {C.empty}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {cards.map((card) => (
            <article key={card.id} className="overflow-hidden rounded-lg border border-border bg-card shadow-card">
              {card.photoUrl ? (
                <div className="relative h-52 bg-surface-muted">
                  <Image
                    src={card.photoUrl}
                    alt={card.isAnonymous ? C.anonymousCard : `Vibe Card photo for ${card.username}`}
                    fill
                    sizes="(max-width: 640px) 100vw, 50vw"
                    className="object-cover"
                  />
                  <Badge className="absolute left-3 top-3 rounded-full" variant="brand">
                    {card.photoMode}
                  </Badge>
                </div>
              ) : (
                <div className="grid h-24 place-items-center bg-surface-muted text-caption text-muted-foreground">
                  {C.noPhoto}
                </div>
              )}
              <div className="space-y-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-small font-semibold text-foreground">
                    {card.isAnonymous ? (card.nickname ?? C.anonymousCard) : `@${card.username}`}
                    {card.nickname && !card.isAnonymous ? <span className="text-muted-foreground"> · {card.nickname}</span> : null}
                  </h3>
                  <Badge variant="outline" className="rounded-full text-caption">
                    {card.visibility}
                  </Badge>
                </div>
                {card.greenFlag ? <p className="text-small text-foreground/90">“{card.greenFlag}”</p> : null}
                {card.promptAnswer ? <p className="text-small text-muted-foreground">{card.promptAnswer}</p> : null}
                {card.interests.length > 0 ? (
                  <p className="text-caption text-muted-foreground">{card.interests.join(" · ")}</p>
                ) : null}
                <p className="text-caption text-muted-foreground">
                  {[card.ageRange, card.area, card.lookingFor].filter(Boolean).join(" · ")}
                </p>
                {tab === "pending" ? (
                  <div className="flex gap-2 border-t border-border pt-3">
                    <Button
                      type="button"
                      size="sm"
                      className="flex-1 rounded-md"
                      disabled={actingId === card.id}
                      onClick={() => void act(card, "approve")}
                    >
                      {actingId === card.id ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
                      {C.approve}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="flex-1 rounded-md text-destructive hover:text-destructive"
                      disabled={actingId === card.id}
                      onClick={() => void act(card, "reject")}
                    >
                      <X className="size-4" aria-hidden />
                      {C.reject}
                    </Button>
                  </div>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
