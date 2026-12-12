"use client";

import { useEffect, useMemo, useRef } from "react";

import type { CelebrationPreset } from "@/config/celebrations";
import { revealTiming } from "@/lib/celebration";
import { prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Message reveal: line-by-line or word-by-word with an algorithmic stagger
 * (longer text reveals slightly faster per unit, total capped by motion
 * tokens). Reduced motion: plain calm text, no animation.
 */
export function RevealText({
  text,
  preset,
  play,
  className,
  onDone,
}: {
  text: string;
  preset: CelebrationPreset;
  play: boolean;
  className?: string;
  onDone?: () => void;
}) {
  const ref = useRef<HTMLParagraphElement>(null);

  const units = useMemo(() => {
    if (preset.reveal === "lines") {
      return text.split("\n").filter(Boolean);
    }
    return text.split(/\s+/).filter(Boolean);
  }, [text, preset.reveal]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !play) return;
    if (prefersReducedMotion()) {
      onDone?.();
      return;
    }
    let cancelled = false;
    let tween: { kill: () => void } | undefined;
    (async () => {
      const { gsap } = await import("gsap");
      if (cancelled || !ref.current) return;
      const targets = ref.current.querySelectorAll<HTMLElement>("[data-unit]");
      const { stagger } = revealTiming(targets.length);
      gsap.set(targets, { opacity: 0, y: 8 });
      tween = gsap.to(targets, {
        opacity: 1,
        y: 0,
        duration: 0.45,
        ease: "power2.out",
        stagger,
        onComplete: () => {
          if (!cancelled) onDone?.();
        },
      });
    })();
    return () => {
      cancelled = true;
      tween?.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play, text, preset.reveal]);

  if (preset.reveal === "lines") {
    return (
      <p ref={ref} className={cn("whitespace-pre-wrap", className)}>
        {units.map((line, i) => (
          <span key={i} data-unit className="block">
            {line}
          </span>
        ))}
      </p>
    );
  }

  return (
    <p ref={ref} className={cn("whitespace-pre-wrap", className)}>
      {units.map((word, i) => (
        <span key={i} data-unit className="inline-block">
          {word}
          {i < units.length - 1 ? "\u00A0" : ""}
        </span>
      ))}
    </p>
  );
}
