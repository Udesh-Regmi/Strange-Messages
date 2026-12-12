"use client";

import { useEffect, useState } from "react";

import { effectsConfig, prefersReducedMotion } from "@/lib/motion";

/**
 * Single gate for decorative effects. Returns false when:
 * - effects.level is "off"
 * - the user prefers reduced motion
 * - the device is touch-only (no fine pointer / no hover)
 * - low core count (<= effects.minCores)
 * - the tab is hidden (effects pause; they resume on return)
 */
export function useEffectsEnabled(): boolean {
  const [enabled, setEnabled] = useState<boolean>(() => effectsConfig.level !== "off");

  useEffect(() => {
    if (effectsConfig.level === "off") {
      setEnabled(false);
      return;
    }
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointerQuery = window.matchMedia("(pointer: fine) and (hover: hover)");

    const evaluate = () => {
      const cores = navigator.hardwareConcurrency ?? 8;
      const lowCore = cores <= effectsConfig.minCores;
      setEnabled(
        !prefersReducedMotion() &&
          !motionQuery.matches &&
          finePointerQuery.matches &&
          !lowCore &&
          !document.hidden,
      );
    };

    evaluate();
    motionQuery.addEventListener("change", evaluate);
    finePointerQuery.addEventListener("change", evaluate);
    document.addEventListener("visibilitychange", evaluate);
    return () => {
      motionQuery.removeEventListener("change", evaluate);
      finePointerQuery.removeEventListener("change", evaluate);
      document.removeEventListener("visibilitychange", evaluate);
    };
  }, []);

  return enabled;
}

/** Intensity multiplier for effect consumers (spotlight strength, tilt, grain). */
export function effectIntensity(enabled: boolean): number {
  if (!enabled) return 0;
  return effectsConfig.level === "low" ? effectsConfig.lowIntensity : 1;
}
