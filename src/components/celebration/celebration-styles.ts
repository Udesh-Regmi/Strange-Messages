import { cn } from "@/lib/utils";

/** Shared layout classes for CelebrationPlayer (one place for the shell). */
export const CelebrationPlayerStyles = {
  root: (className?: string) =>
    cn("relative isolate overflow-hidden rounded-lg border border-border bg-background p-4 shadow-card sm:p-6", className),
} as const;
