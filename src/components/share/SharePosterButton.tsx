"use client";

import { useState } from "react";
import { ImageDown, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { drawSharePoster, downloadCanvasPng } from "@/lib/share-poster";
import { useToast } from "@/hooks/use-toast";

type Props = {
  headline: string;
  subline?: string;
  eyebrow?: string;
  /** Absolute URL for the QR. Wins over `path`. */
  url?: string;
  /** Path appended to the current origin (e.g. `/u/alice`). */
  path?: string;
  filename?: string;
  label?: string;
};

/**
 * Downloads a 1080×1350 PNG poster (headline + QR + link) drawn on canvas.
 * The shareable artefact the core loop was missing: copy-link alone does
 * not survive being screenshot into a story or bio.
 */
export function SharePosterButton({ headline, subline, eyebrow, url, path, filename, label }: Props) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    try {
      const target =
        url ?? (path ? `${window.location.origin}${path}` : window.location.href);
      const canvas = await drawSharePoster({ url: target, headline, subline, eyebrow });
      await downloadCanvasPng(canvas, filename ?? "strange-messages-poster.png");
    } catch {
      toast({ title: "Could not create the poster", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      className="rounded-md"
      onClick={() => void download()}
      disabled={busy}
    >
      {busy ? (
        <Loader2 className="size-4 animate-spin" aria-hidden />
      ) : (
        <ImageDown className="size-4" aria-hidden />
      )}
      {label ?? "Save poster"}
    </Button>
  );
}
