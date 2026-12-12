"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";

import { threadReactions } from "@/config/threads";
import type { ReactionTargetType } from "@/modules/threads/threads.model";
import type { ReactionSummary } from "@/modules/threads/threads.service";
import { cn } from "@/lib/utils";

type ReactionBarProps = {
  targetType: ReactionTargetType;
  targetId: string;
  summaries: ReactionSummary[];
  /** Toggle endpoint; nearby rooms pass their own. */
  endpoint?: string;
};

/** Icon reaction row (lucide icons, never emojis). Toggle via the shared reactions API. */
export function ReactionBar({
  targetType,
  targetId,
  summaries,
  endpoint = "/api/threads/reactions",
}: ReactionBarProps) {
  const { status } = useSession();
  const [local, setLocal] = useState<ReactionSummary[]>(summaries);
  const [busy, setBusy] = useState(false);

  const toggle = async (reactionId: string) => {
    if (status !== "authenticated" || busy) return;
    setBusy(true);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType, targetId, reactionId }),
      });
      const data = await response.json().catch(() => null);
      if (response.ok && data?.success) {
        setLocal(
          (data.reactions as ReactionSummary[]).filter(
            (r) => r.targetType === targetType && r.targetId === targetId
          )
        );
      }
    } catch {
      // feedback: button simply does not change
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap gap-1.5" aria-label="Reactions">
      {threadReactions.map(({ id, label, icon: Icon }) => {
        const summary = local.find((r) => r.reactionId === id);
        const active = Boolean(summary?.mine);
        return (
          <button
            key={id}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={active}
            disabled={status !== "authenticated" || busy}
            onClick={() => void toggle(id)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1.5 text-caption font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground disabled:opacity-60",
              active && "border-primary/50 bg-primary/10 text-primary"
            )}
          >
            <Icon className="size-3.5" aria-hidden />
            {summary?.count ?? 0}
          </button>
        );
      })}
    </div>
  );
}
