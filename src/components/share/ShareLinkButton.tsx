"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { copy } from "@/config/copy";
import { useToast } from "@/hooks/use-toast";

/** Copies the current page link with feedback. */
export function ShareLinkButton({ label }: { label?: string }) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast({ title: copy.vibeCard.copied });
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      toast({ title: "Could not copy. Please copy the link manually.", variant: "destructive" });
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      className="rounded-md"
      onClick={() => void copyLink()}
    >
      {copied ? (
        <Check className="size-4" aria-hidden />
      ) : (
        <Link2 className="size-4" aria-hidden />
      )}
      {label ?? copy.vibeCard.share}
    </Button>
  );
}
