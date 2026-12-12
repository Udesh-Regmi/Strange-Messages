"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { motion } from "framer-motion";
import { Heart } from "lucide-react";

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
import { emotionalTouches } from "@/config/copy";
import { routes } from "@/config/site";
import { useToast } from "@/hooks/use-toast";
import { motionTokens, prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

type LoveButtonProps = {
  /** Share id or public id — the server resolves either. */
  wishIdentifier: string;
  initialLoved?: boolean;
  initialCount?: number;
  className?: string;
};

/**
 * The one allowed emotional touch: a quiet heart.
 * Optimistic toggle, Framer spring, tiny GSAP dot burst on love.
 * Guests get a calm sign-in prompt instead of an action.
 */
export function LoveButton({ wishIdentifier, initialLoved = false, initialCount = 0, className }: LoveButtonProps) {
  const { status } = useSession();
  const { toast } = useToast();
  const [loved, setLoved] = useState(initialLoved);
  const [count, setCount] = useState(initialCount);
  const [busy, setBusy] = useState(false);
  const [promptOpen, setPromptOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);

  if (!emotionalTouches.enabled) return null;

  const burst = async () => {
    const wrap = wrapRef.current;
    if (!wrap || prefersReducedMotion()) return;
    const { gsap } = await import("gsap");
    const { dots, distance, duration } = motionTokens.celebration.loveBurst;
    const spans: HTMLSpanElement[] = [];
    for (let i = 0; i < dots; i++) {
      const dot = document.createElement("span");
      dot.className = "pointer-events-none absolute left-1/2 top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary";
      wrap.appendChild(dot);
      spans.push(dot);
      const angle = (i / dots) * Math.PI * 2;
      gsap.fromTo(
        dot,
        { x: 0, y: 0, opacity: 1, scale: 1 },
        {
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance,
          opacity: 0,
          scale: 0.4,
          duration,
          ease: "power2.out",
          onComplete: () => dot.remove(),
        }
      );
    }
  };

  const toggle = async () => {
    if (status !== "authenticated") {
      setPromptOpen(true);
      return;
    }
    if (busy) return;
    setBusy(true);
    const prevLoved = loved;
    const prevCount = count;
    const nextLoved = !loved;
    setLoved(nextLoved);
    setCount((c) => Math.max(0, c + (nextLoved ? 1 : -1)));
    if (nextLoved) void burst();
    try {
      const res = await fetch(`/api/wishes/${encodeURIComponent(wishIdentifier)}/love`, { method: "POST" });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) throw new Error(data?.message ?? "Could not save your love.");
      setLoved(Boolean(data.loved));
      setCount(typeof data.lovesCount === "number" ? data.lovesCount : prevCount);
    } catch (error) {
      setLoved(prevLoved);
      setCount(prevCount);
      toast({
        title: "Could not update love",
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <span ref={wrapRef} className={cn("relative inline-flex items-center", className)}>
        <motion.button
          type="button"
          onClick={() => void toggle()}
          disabled={busy && status === "authenticated"}
          whileTap={prefersReducedMotion() ? undefined : { scale: motionTokens.tap.scale }}
          aria-pressed={loved}
          aria-label={loved ? "Remove love" : "Love this wish"}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-caption font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            loved ? "text-primary" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <motion.span
            key={loved ? "loved" : "unlove"}
            initial={{ scale: 0.6 }}
            animate={{ scale: 1 }}
            transition={motionTokens.spring.snappy}
            className="inline-flex"
          >
            <Heart className={cn("size-4", loved && "fill-primary text-primary")} aria-hidden />
          </motion.span>
          {count > 0 || loved ? <span>{count}</span> : null}
        </motion.button>
      </span>

      <AlertDialog open={promptOpen} onOpenChange={setPromptOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sign in to love a wish</AlertDialogTitle>
            <AlertDialogDescription>
              Loving a wish takes two seconds and means a lot to its maker.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Not now</AlertDialogCancel>
            <AlertDialogAction asChild>
              <Link href={routes.signIn}>Sign in</Link>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
