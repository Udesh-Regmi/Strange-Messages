"use client";

import { useEffectsEnabled, effectIntensity } from "@/hooks/useEffectsEnabled";
import { effectsConfig } from "@/lib/motion";

/**
 * Film grain (+ dark vignette). Purely decorative, pointer-transparent,
 * opacity from motion.ts. Renders nothing when effects are off/gated.
 */
export function EffectsOverlay() {
  const enabled = useEffectsEnabled();
  const intensity = effectIntensity(enabled);
  if (intensity === 0) return null;
  return (
    <>
      <div
        aria-hidden
        className="fx-grain pointer-events-none fixed inset-0 z-[70] mix-blend-overlay"
        style={{ opacity: effectsConfig.grainOpacity * intensity }}
      />
      <div aria-hidden className="fx-vignette pointer-events-none fixed inset-0 z-[69]" />
    </>
  );
}
