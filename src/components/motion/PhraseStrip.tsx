"use client";

import { useEffect, useRef, useState } from "react";

import { motionTokens, prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Slow marquee of short phrases. Speed reacts to scroll velocity and eases
 * back to the base speed; pauses on hover. Static list for reduced motion.
 */
export function PhraseStrip({
  phrases,
  className,
}: {
  phrases: readonly string[];
  className?: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setReduced(prefersReducedMotion());
  }, []);

  useEffect(() => {
    if (reduced) return;
    const track = trackRef.current;
    if (!track) return;

    let velocity = 0;
    let lastScrollY = window.scrollY;
    let offset = 0;
    let tickerCleanup: (() => void) | undefined;

    const onScroll = () => {
      const delta = Math.abs(window.scrollY - lastScrollY);
      lastScrollY = window.scrollY;
      velocity = Math.min(velocity + delta, motionTokens.phraseStrip.maxSpeed * 4);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const start = async () => {
      const { gsap } = await import("gsap");
      const tick = (_time: number, deltaTime: number) => {
        const dt = Math.min(deltaTime / 1000, 0.05);
        velocity *= 0.94; // ease back toward base speed
        const boost = Math.min(velocity * motionTokens.phraseStrip.velocityBoost, motionTokens.phraseStrip.maxSpeed - motionTokens.phraseStrip.baseSpeed);
        const speed = pausedRef.current ? 0 : motionTokens.phraseStrip.baseSpeed + Math.max(0, boost);
        offset -= speed * dt;
        const half = track.scrollWidth / 2;
        if (half > 0 && offset <= -half) offset += half;
        track.style.transform = `translate3d(${offset}px, 0, 0)`;
      };
      gsap.ticker.add(tick);
      tickerCleanup = () => gsap.ticker.remove(tick);
    };
    void start();

    return () => {
      window.removeEventListener("scroll", onScroll);
      tickerCleanup?.();
    };
  }, [reduced]);

  if (reduced) {
    return (
      <div className={cn("flex flex-wrap items-center justify-center gap-x-4 gap-y-2", className)}>
        {phrases.map((phrase, index) => (
          <span key={phrase} className="inline-flex items-center gap-4">
            {index > 0 && <span className="size-1 rounded-full bg-border" aria-hidden />}
            <span>{phrase}</span>
          </span>
        ))}
      </div>
    );
  }

  const row = (hidden: boolean) => (
    <div aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {phrases.map((phrase) => (
        <span key={phrase} className="inline-flex items-center whitespace-nowrap">
          <span className="px-4">{phrase}</span>
          <span className="size-1 rounded-full bg-border" aria-hidden />
        </span>
      ))}
    </div>
  );

  return (
    <div
      className={cn("overflow-hidden", className)}
      onMouseEnter={() => { pausedRef.current = true; }}
      onMouseLeave={() => { pausedRef.current = false; }}
      onFocus={() => { pausedRef.current = true; }}
      onBlur={() => { pausedRef.current = false; }}
    >
      <div ref={trackRef} className="flex w-max will-change-transform">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
