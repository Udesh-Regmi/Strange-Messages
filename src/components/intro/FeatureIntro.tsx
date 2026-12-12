"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { introFeatures, introSeenKey, type IntroFeatureId } from "@/config/intros";
import { copy } from "@/config/copy";
import { hasSeenFlag, markSeenFlag, recordHasSeen } from "@/lib/seenFlags";
import { motionTokens } from "@/lib/motion";
import { cn } from "@/lib/utils";

const H = copy.introsHelp;

/** Persist a seen flag locally (guests) and on the user record (signed-in). */
export function persistSeen(key: string, seen: boolean) {
  if (seen) markSeenFlag(key);
  void fetch("/api/me/seen", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key, seen }),
    keepalive: true,
  }).catch(() => undefined);
}

type FeatureIntroProps = {
  feature: IntroFeatureId;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Mark seen when the dialog closes (once-flow). Off when reopened from PageHelp. */
  markOnClose?: boolean;
};

/** Multi-step feature intro dialog (ResponsiveDialog). Simple animated shapes, no stock images. */
export function FeatureIntro({ feature, open, onOpenChange, markOnClose = true }: FeatureIntroProps) {
  const intro = introFeatures[feature];
  const [step, setStep] = useState(0);
  const isLast = step === intro.steps.length - 1;
  const current = intro.steps[step];
  const Icon = current?.icon ?? intro.icon;

  useEffect(() => {
    if (open) setStep(0);
  }, [open, feature]);

  function close(seen: boolean) {
    if (seen && markOnClose) persistSeen(introSeenKey(feature), true);
    onOpenChange(false);
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => (next ? onOpenChange(true) : close(true))}
      title={intro.title}
      description={H.stepOf(step + 1, intro.steps.length)}
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <Button type="button" variant="ghost" className="rounded-md" onClick={() => close(true)}>
            {H.skip}
          </Button>
          <div className="flex items-center gap-2">
            {step > 0 ? (
              <Button type="button" variant="outline" className="rounded-md" onClick={() => setStep((s) => s - 1)}>
                {H.back}
              </Button>
            ) : null}
            {isLast ? (
              <Button type="button" className="rounded-md" onClick={() => close(true)}>
                {H.gotIt}
              </Button>
            ) : (
              <Button type="button" className="rounded-md" onClick={() => setStep((s) => s + 1)}>
                {H.next}
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-5 py-2">
        <div className="flex justify-center" aria-hidden>
          <motion.div
            key={`${feature}-${step}`}
            initial={{ opacity: 0, scale: 0.85, rotate: -4 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: motionTokens.duration.base, ease: [...motionTokens.ease.out] }}
            className="relative grid size-24 place-items-center rounded-lg border border-border bg-surface-muted text-primary shadow-card"
          >
            <span className="hairline-brass absolute inset-x-6 top-3" />
            <Icon className="size-10" aria-hidden />
            <span className="hairline-brass absolute inset-x-6 bottom-3" />
          </motion.div>
        </div>
        <div className="text-center">
          <h3 className="font-display text-h3 text-foreground">{current?.title}</h3>
          <p className="mx-auto mt-2 max-w-sm text-small leading-6 text-muted-foreground">{current?.text}</p>
        </div>
        <div className="flex justify-center gap-1.5" aria-hidden>
          {intro.steps.map((dot, index) => (
            <span
              key={dot.title}
              className={cn("size-2 rounded-full", index === step ? "bg-primary" : "bg-border")}
            />
          ))}
        </div>
      </div>
    </ResponsiveDialog>
  );
}

/** Shows the intro once per user (server flag) / guest (localStorage, legacy-mapped). */
export function AutoFeatureIntro({ feature }: { feature: IntroFeatureId }) {
  const [open, setOpen] = useState(false);
  const key = introSeenKey(feature);

  useEffect(() => {
    let cancelled = false;
    if (hasSeenFlag(key)) return;
    setOpen(true);
    void fetch("/api/me/seen")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: unknown) => {
        if (cancelled) return;
        const flags =
          data && typeof data === "object" && "seenFlags" in data
            ? ((data as { seenFlags: Record<string, unknown> }).seenFlags ?? {})
            : {};
        if (recordHasSeen(flags, key)) setOpen(false);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feature]);

  return <FeatureIntro feature={feature} open={open} onOpenChange={setOpen} />;
}
