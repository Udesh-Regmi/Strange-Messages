"use client";

import { motion } from "framer-motion";
import { Gift, MailOpen } from "lucide-react";

import type { CelebrationPreset } from "@/config/celebrations";
import { copy } from "@/config/copy";
import { fade, scaleIn } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Sealed envelope / curtain intro overlay. Tap (or auto) opens the wish. */
export function EnvelopeIntro({
  preset,
  onOpen,
  className,
}: {
  preset: CelebrationPreset;
  onOpen: () => void;
  className?: string;
}) {
  if (preset.intro === "fade") return null;

  if (preset.intro === "curtain") {
    return (
      <motion.div variants={fade} initial="hidden" animate="show" className={cn("absolute inset-0 z-10", className)}>
        <div className="absolute inset-y-0 left-0 w-1/2 border-r border-border bg-surface-muted" aria-hidden />
        <div className="absolute inset-y-0 right-0 w-1/2 border-l border-border bg-surface-muted" aria-hidden />
        <div className="relative flex h-full items-center justify-center">
          <motion.button
            type="button"
            variants={scaleIn}
            initial="hidden"
            animate="show"
            onClick={onOpen}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-5 py-2.5 text-small font-medium text-foreground shadow-card transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Gift className="size-4 text-primary" aria-hidden />
            {copy.celebration.tapToOpen}
          </motion.button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div variants={fade} initial="hidden" animate="show" className={cn("absolute inset-0 z-10", className)}>
      <div className="flex h-full flex-col items-center justify-center gap-4 bg-surface-muted/60 p-6">
        <motion.button
          type="button"
          variants={scaleIn}
          initial="hidden"
          animate="show"
          onClick={onOpen}
          aria-label={copy.celebration.tapToOpen}
          className="group relative flex w-56 flex-col items-center gap-3 rounded-lg border border-border bg-card px-6 py-8 shadow-card transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="absolute inset-x-0 top-0 h-10 rounded-t-lg border-b border-border bg-surface-muted [clip-path:polygon(0_0,100%_0,50%_100%)]" aria-hidden />
          <MailOpen className="mt-4 size-8 text-primary transition-transform group-hover:scale-110" aria-hidden />
          <span className="text-center text-small font-medium text-foreground">
            {copy.celebration.tapToOpen}
          </span>
        </motion.button>
      </div>
    </motion.div>
  );
}
