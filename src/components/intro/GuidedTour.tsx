"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { motion, AnimatePresence } from "framer-motion";

import { Button } from "@/components/ui/button";
import { copy } from "@/config/copy";
import { hasSeenFlag } from "@/lib/seenFlags";
import { persistSeen } from "@/components/intro/FeatureIntro";
import { motionTokens } from "@/lib/motion";
import { cn } from "@/lib/utils";

const TOUR_KEY = "tour:guided";
const T = copy.tourHelp;

type TargetRect = { top: number; left: number; width: number; height: number } | null;

/**
 * First-login guided tour: Popover-style card anchored to `data-tour` targets
 * with a dimmed spotlight (target-sized hole via an oversized shadow).
 * Steps whose target is missing render as a centered card. Skip/Back included.
 */
export function GuidedTour() {
  const [active, setActive] = useState(false);
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<TargetRect>(null);
  const rafRef = useRef<number | undefined>(undefined);

  const measure = useCallback(() => {
    const targetId = T.steps[step]?.target;
    if (!targetId) {
      setRect(null);
      return;
    }
    const el = document.querySelector<HTMLElement>(`[data-tour="${targetId}"]`);
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
  }, [step]);

  useEffect(() => {
    if (hasSeenFlag(TOUR_KEY)) return;
    const timer = window.setTimeout(() => setActive(true), 600);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!active) return;
    measure();
    const onChange = () => {
      cancelAnimationFrame(rafRef.current ?? 0);
      rafRef.current = requestAnimationFrame(measure);
    };
    window.addEventListener("resize", onChange);
    window.addEventListener("scroll", onChange, true);
    return () => {
      window.removeEventListener("resize", onChange);
      window.removeEventListener("scroll", onChange, true);
      cancelAnimationFrame(rafRef.current ?? 0);
    };
  }, [active, measure]);

  function finish() {
    persistSeen(TOUR_KEY, true);
    setActive(false);
    setStep(0);
  }

  if (!active) return null;
  const current = T.steps[step];
  if (!current) return null;
  const isLast = step === T.steps.length - 1;

  const cardPosition: CSSProperties = rect
    ? {
        top: Math.min(rect.top + rect.height + 12, window.innerHeight - 220),
        left: Math.max(12, Math.min(rect.left, window.innerWidth - 320)),
      }
    : { top: "50%", left: "50%", transform: "translate(-50%, -50%)" };

  return (
    <div className="fixed inset-0 z-[80]" role="dialog" aria-label={current.title} aria-live="polite">
      {rect ? (
        <div
          aria-hidden
          className="pointer-events-none absolute rounded-lg ring-2 ring-primary"
          style={{
            top: rect.top - 6,
            left: rect.left - 6,
            width: rect.width + 12,
            height: rect.height + 12,
            boxShadow: "0 0 0 9999px rgb(0 0 0 / 0.55)",
          }}
        />
      ) : (
        <div aria-hidden className="absolute inset-0 bg-foreground/55" />
      )}
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, y: motionTokens.distance.sm }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -motionTokens.distance.sm }}
          transition={{ duration: motionTokens.duration.base, ease: [...motionTokens.ease.out] }}
          className={cn(
            "absolute w-[calc(100vw-2rem)] max-w-xs rounded-lg border border-border bg-card p-4 shadow-overlay",
            !rect && "-translate-x-1/2 -translate-y-1/2",
          )}
          style={cardPosition}
        >
          <p className="eyebrow-label text-primary">
            {step + 1} / {T.steps.length}
          </p>
          <h2 className="mt-1 font-display text-h3 text-foreground">{current.title}</h2>
          <p className="mt-2 text-small leading-6 text-muted-foreground">{current.text}</p>
          <div className="mt-4 flex items-center justify-between gap-2">
            <Button type="button" variant="ghost" size="sm" className="rounded-md" onClick={finish}>
              {T.skip}
            </Button>
            <div className="flex gap-2">
              {step > 0 ? (
                <Button type="button" variant="outline" size="sm" className="rounded-md" onClick={() => setStep((s) => s - 1)}>
                  {T.back}
                </Button>
              ) : null}
              {isLast ? (
                <Button type="button" size="sm" className="rounded-md" onClick={finish}>
                  {T.finish}
                </Button>
              ) : (
                <Button type="button" size="sm" className="rounded-md" onClick={() => setStep((s) => s + 1)}>
                  {T.next}
                </Button>
              )}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
