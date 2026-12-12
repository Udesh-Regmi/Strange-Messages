import type { Transition, Variants } from "framer-motion";

/**
 * Single control file for all animation values.
 * Components import from here — never inline durations, easings or distances.
 */

export const motionTokens = {
  duration: {
    fast: 0.2,
    base: 0.35,
    slow: 0.55,
    /** Decorative count-up / hero only; still kept short. */
    countUp: 0.7,
  },
  ease: {
    out: [0.22, 1, 0.36, 1] as const,
    inOut: [0.65, 0, 0.35, 1] as const,
  },
  distance: {
    sm: 8,
    base: 16,
    lg: 24,
  },
  stagger: {
    children: 0.08,
    /** Per grid step for GSAP algorithmic stagger (distance from center). */
    grid: 0.06,
    maxDelay: 0.42,
  },
  viewport: {
    /** ScrollTrigger / whileInView trigger point. */
    trigger: "top 88%",
    amount: 0.25,
  },
  spring: {
    soft: { type: "spring", stiffness: 260, damping: 24, mass: 0.9 } satisfies Transition,
    snappy: { type: "spring", stiffness: 420, damping: 30, mass: 0.7 } satisfies Transition,
  },
  tap: { scale: 0.97 },
  hover: { scale: 1.02 },
  magnetic: {
    /** Max pull in px, and fraction of cursor offset applied. */
    maxPull: 6,
    strength: 0.25,
  },
  phraseStrip: {
    /** Base marquee speed in px/second; scroll velocity adds on top, then eases back. */
    baseSpeed: 36,
    velocityBoost: 0.08,
    maxSpeed: 260,
  },
  parallax: {
    /** yPercent travel for the single hero parallax element. */
    yPercent: 8,
  },
  celebration: {
    /** Intro envelope/curtain duration in seconds. */
    intro: 1.1,
    /** Whole celebration budget: intro + reveal + burst, then calm. */
    maxTotal: 8,
    /** Longest message-reveal window; per-unit stagger is derived from this. */
    maxReveal: 2.4,
    minUnitStagger: 0.045,
    /** Seconds particles stay alive after the burst. */
    burstLife: 2.2,
    particleCaps: { desktop: 140, mobile: 70, lowCpu: 40 },
    /** Love-button micro-burst (Phase C). */
    loveBurst: { dots: 7, distance: 22, duration: 0.45 },
  },
  /** Phase 2 glass-free effects: every value lives here, one control. */
  effects: {
    /** Cursor spotlight radius in px (hero + cards, hover-capable devices only). */
    spotlightRadius: 340,
    /** Max card tilt in degrees. */
    tiltMax: 4,
    /** Film-grain overlay opacity (0.03–0.04). */
    grainOpacity: 0.035,
    /** Slow light-sheen sweep duration in seconds. */
    sheenDuration: 1.1,
    /** Intensity multiplier when effects.level is "low". */
    lowIntensity: 0.5,
    /** At or below this many logical cores, effects stay off. */
    minCores: 4,
  },
} as const;

export type EffectsLevel = "off" | "low" | "full";

/** One switch for all decorative effects. Flip here, everywhere follows. */
export const effectsConfig: { level: EffectsLevel } & typeof motionTokens.effects = {
  level: "full",
  ...motionTokens.effects,
};

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Distance-based delay: steps away from `centerIndex` × the grid stagger constant. */
export function gridCenterDelay(index: number, centerIndex: number): number {
  const steps = Math.abs(index - centerIndex);
  return Math.min(steps * motionTokens.stagger.grid, motionTokens.stagger.maxDelay);
}

/** Euclidean distance (px) → delay, used by GSAP grid reveals. */
export function distanceDelay(distancePx: number): number {
  return Math.min((distancePx / 240) * motionTokens.stagger.grid * 4, motionTokens.stagger.maxDelay);
}

const baseTransition: Transition = {
  duration: motionTokens.duration.base,
  ease: [...motionTokens.ease.out],
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: motionTokens.distance.base },
  show: { opacity: 1, y: 0, transition: baseTransition },
};

export const fade: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.out] } },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  show: { opacity: 1, scale: 1, transition: baseTransition },
  exit: { opacity: 0, scale: 0.97, transition: { duration: motionTokens.duration.fast } },
};

/** Parent that staggers `fadeUp` / `listItem` children. */
export const staggerContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: motionTokens.stagger.children, delayChildren: 0.04 } },
};

export const listItem: Variants = {
  hidden: { opacity: 0, y: motionTokens.distance.sm },
  show: { opacity: 1, y: 0, transition: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.out] } },
  exit: { opacity: 0, scale: 0.98, transition: { duration: motionTokens.duration.fast } },
};

/** Chat bubble enter (Phase 8). */
export const messageBubble: Variants = {
  hidden: { opacity: 0, y: motionTokens.distance.sm, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.out] } },
};

/** Reduced-motion-safe variants: fade only, no movement. */
export function reducedSafe(variant: Variants): Variants {
  if (typeof window === "undefined" || !prefersReducedMotion()) return variant;
  return {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { duration: motionTokens.duration.fast } },
  };
}

/** Page enter: short fade + 8px rise (template.tsx). */
export const pageTransition: Variants = {
  hidden: { opacity: 0, y: motionTokens.distance.sm },
  show: { opacity: 1, y: 0, transition: { duration: motionTokens.duration.base, ease: [...motionTokens.ease.out] } },
};
export const whileTap = { scale: motionTokens.tap.scale } as const;
export const whileHover = { scale: motionTokens.hover.scale } as const;
