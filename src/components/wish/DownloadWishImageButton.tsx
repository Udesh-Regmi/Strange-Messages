"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { copy } from "@/config/copy";
import { getCelebrationPresetById } from "@/lib/celebration";
import { drawWishPoster, downloadCanvasPng, type WishPosterData } from "@/lib/share-poster";
import { useToast } from "@/hooks/use-toast";

/** Anything with the public-safe poster fields (public or link wish views). */
export type PosterWish = WishPosterData;

/**
 * Download a wish as a PNG poster (stories/status). Drawn by the shared
 * canvas engine in lib/share-poster.ts with the PUBLIC DTO only — no
 * names can leak into it. When `url`/`path` is given, the poster carries
 * a QR + link footer so the shared image leads back to the wish.
 */
export function DownloadWishImageButton({
  wish,
  url,
  path,
}: {
  wish: PosterWish;
  url?: string;
  path?: string;
}) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    try {
      const target =
        url ?? (path ? `${window.location.origin}${path}` : undefined);
      const canvas = await drawWishPoster({
        wish,
        url: target,
        accentPreset: getCelebrationPresetById(wish.celebrationPresetId),
      });
      await downloadCanvasPng(canvas, "wish.png");
    } catch {
      toast({ title: "Could not create the image", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button type="button" variant="outline" className="rounded-md" onClick={() => void download()} disabled={busy}>
      {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Download className="size-4" aria-hidden />}
      {copy.publicWish.download}
    </Button>
  );
}
