"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { prefersReducedMotion } from "@/lib/motion";

export type CelebrationPhase = "intro" | "playing" | "done";

/**
 * Celebration state machine: intro → playing → done (quiet).
 * Skip is always available; Replay restarts from the beginning.
 * Reduced motion collapses intro and burst to a gentle fade.
 */
export function useCelebration(opts: { requireTap: boolean; introStyle: string }) {
  const reduced = useRef(false);
  const [phase, setPhase] = useState<CelebrationPhase>("intro");
  const [replayKey, setReplayKey] = useState(0);
  const autoTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    reduced.current = prefersReducedMotion();
    if (reduced.current || opts.introStyle === "fade" || !opts.requireTap) {
      setPhase("playing");
    }
    return () => window.clearTimeout(autoTimer.current);
  }, [opts.introStyle, opts.requireTap]);

  const open = useCallback(() => setPhase("playing"), []);
  const finish = useCallback(() => setPhase("done"), []);
  const skip = useCallback(() => setPhase("done"), []);
  const replay = useCallback(() => {
    setReplayKey((k) => k + 1);
    setPhase(opts.introStyle === "fade" || prefersReducedMotion() ? "playing" : "intro");
    if (opts.introStyle === "fade" || prefersReducedMotion() || !opts.requireTap) {
      setPhase("playing");
    }
  }, [opts.introStyle, opts.requireTap]);

  const isReduced = () => reduced.current || prefersReducedMotion();

  return { phase, replayKey, open, finish, skip, replay, isReduced };
}
