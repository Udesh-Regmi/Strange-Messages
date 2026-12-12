"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { RotateCcw, SkipForward, Volume2, VolumeX } from "lucide-react";

import type { CelebrationPreset } from "@/config/celebrations";
import { copy } from "@/config/copy";
import { CelebrationPlayerStyles } from "./celebration-styles";
import { EnvelopeIntro } from "./EnvelopeIntro";
import { ParticleField, type ParticleFieldHandle } from "./ParticleField";
import { RevealText } from "./RevealText";
import { useCelebration } from "./use-celebration";
import { Button } from "@/components/ui/button";
import { fadeUp, motionTokens } from "@/lib/motion";

/**
 * The full celebration sequence, composed from small pieces:
 * intro (envelope/curtain) → message reveal → particle burst → quiet finale.
 * Total scripted time stays under ~8s. Skip is visible from the start;
 * Replay appears at the finale. Everything stops on unmount.
 */
export function CelebrationPlayer({
  preset,
  seed,
  message,
  caption,
  header,
  footer,
  requireTap = true,
  className,
}: {
  preset: CelebrationPreset;
  seed: string;
  message: string;
  caption?: string;
  header?: ReactNode;
  footer?: ReactNode;
  requireTap?: boolean;
  className?: string;
}) {
  const { phase, replayKey, open, finish, skip, replay, isReduced } = useCelebration({
    requireTap,
    introStyle: preset.intro,
  });
  const particlesRef = useRef<ParticleFieldHandle>(null);
  const [soundOn, setSoundOn] = useState(false);
  const timers = useRef<number[]>([]);

  // Reveal → burst → settle, timed from motion tokens.
  useEffect(() => {
    if (phase !== "playing") return;
    const reduced = isReduced();
    const burstAt = reduced ? 0 : 650;
    const settleAt = reduced
      ? 900
      : Math.min(
          motionTokens.celebration.maxTotal,
          burstAt / 1000 + motionTokens.celebration.burstLife + 0.6
        ) * 1000;

    const t1 = window.setTimeout(() => {
      if (!reduced) particlesRef.current?.burst();
      if (soundOn) playChime();
    }, burstAt);
    const t2 = window.setTimeout(finish, settleAt);
    timers.current.push(t1, t2);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, replayKey, preset.id]);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((t) => window.clearTimeout(t));
  }, []);

  const captionText = caption ?? copy.celebration.captions[preset.captionTone] ?? copy.celebration.captions.warm;

  return (
    <div className={CelebrationPlayerStyles.root(className)}>
      <ParticleField ref={particlesRef} preset={preset} seed={seed} />

      <div className="relative z-[1] flex justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="rounded-md text-muted-foreground"
          onClick={() => setSoundOn((v) => !v)}
          aria-label={soundOn ? copy.celebration.soundOff : copy.celebration.soundOn}
        >
          {soundOn ? <Volume2 className="size-4" aria-hidden /> : <VolumeX className="size-4" aria-hidden />}
        </Button>
        {phase !== "done" && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-md text-muted-foreground"
            onClick={skip}
          >
            <SkipForward className="size-4" aria-hidden />
            {copy.celebration.skip}
          </Button>
        )}
      </div>

      <motion.div variants={fadeUp} initial="hidden" animate="show" className="relative z-[1] mt-2">
        {header}
        {phase === "done" ? (
          <div className="rounded-lg border border-border bg-card p-6 shadow-card sm:p-8">
            <p className="whitespace-pre-wrap text-[15px] leading-7 text-foreground/90">{message}</p>
            <p className="mt-4 text-small text-muted-foreground">{captionText}</p>
          </div>
        ) : (
          <div className="rounded-lg border border-border bg-card p-6 shadow-card sm:p-8" aria-live="polite">
            <RevealText
              key={replayKey}
              text={message}
              preset={preset}
              play={phase === "playing"}
              className="text-[15px] leading-7 text-foreground/90"
            />
            {phase === "playing" && (
              <p className="mt-4 text-small text-muted-foreground">{captionText}</p>
            )}
          </div>
        )}
      </motion.div>

      {phase === "intro" && (
        <EnvelopeIntro preset={preset} onOpen={open} />
      )}

      {phase === "done" && (
        <motion.div variants={fadeUp} initial="hidden" animate="show" className="relative z-[1] mt-4 flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" className="rounded-md" onClick={replay}>
            <RotateCcw className="size-4" aria-hidden />
            {copy.celebration.replay}
          </Button>
          {footer}
        </motion.div>
      )}
    </div>
  );
}

function playChime() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.12;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.06, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.5);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.55);
    });
    window.setTimeout(() => void ctx.close().catch(() => undefined), 1200);
  } catch {
    // sound is optional; stay silent on failure
  }
}
