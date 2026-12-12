"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { Bookmark, BookmarkCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { copy } from "@/config/copy";
import type { SavedTargetType } from "@/modules/saved/saved.model";
import { cn } from "@/lib/utils";

type BookmarkButtonProps = {
  targetType: SavedTargetType;
  targetId: string;
  initialSaved?: boolean;
  className?: string;
};

export function BookmarkButton({
  targetType,
  targetId,
  initialSaved = false,
  className,
}: BookmarkButtonProps) {
  const { status } = useSession();
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);

  if (status !== "authenticated") return null;

  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    const previous = saved;
    setSaved(!saved);
    try {
      const response = await fetch("/api/saved", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType, targetId }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        setSaved(previous);
        return;
      }
      setSaved(Boolean(data.saved));
    } catch {
      setSaved(previous);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className={cn("gap-1.5 rounded-md text-muted-foreground", saved && "text-primary", className)}
      onClick={() => void toggle()}
      disabled={busy}
      aria-pressed={saved}
      aria-label={saved ? copy.saved.remove : copy.saved.save}
    >
      {saved ? (
        <BookmarkCheck className="size-3.5" aria-hidden />
      ) : (
        <Bookmark className="size-3.5" aria-hidden />
      )}
      {saved ? copy.saved.saved : copy.saved.save}
    </Button>
  );
}
