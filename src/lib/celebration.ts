/**
 * Celebration engine helpers (pure).
 *
 * Diagnosis of the previous implementation (canvas-confetti one-shot):
 * - identical for every wish: no occasion/relationship variation, hardcoded
 *   hex colours instead of design tokens;
 * - no intro or message-reveal sequence, no Replay/Skip;
 * - fixed particle count regardless of device, cannot be cancelled,
 *   does not pause when the tab is hidden;
 * - reduced-motion users got nothing at all.
 * The new engine fixes each cause: presets by combination, seeded variation
 * per wish, a GSAP timeline with intro → reveal → burst → quiet finale,
 * device-capped single-canvas particles, and full cleanup on unmount.
 */
import {
  combinationCelebrationPresets,
  globalCelebrationPreset,
  normalizeOccasion,
  normalizeRelationship,
  occasionCelebrationPresets,
  type CelebrationPreset,
} from "@/config/celebrations";
import { motionTokens } from "@/lib/motion";

/** Fallback chain: exact combination → occasion default → global default. */
export function getCelebrationPreset(input: {
  occasion?: string | null;
  relationship?: string | null;
}): CelebrationPreset {
  const occasion = normalizeOccasion(input.occasion);
  const relationship = normalizeRelationship(input.relationship);
  return (
    combinationCelebrationPresets[`${occasion}:${relationship}`] ??
    occasionCelebrationPresets[occasion] ??
    globalCelebrationPreset
  );
}

export function resolveCelebrationPresetId(input: {
  occasion?: string | null;
  relationship?: string | null;
}): string {
  return getCelebrationPreset(input).id;
}

export function getCelebrationPresetById(id?: string | null): CelebrationPreset {
  if (id) {
    const exact = Object.values(combinationCelebrationPresets).find((p) => p.id === id);
    if (exact) return exact;
    const occasion = Object.values(occasionCelebrationPresets).find((p) => p.id === id);
    if (occasion) return occasion;
  }
  return globalCelebrationPreset;
}

/** Deterministic PRNG (mulberry32) seeded from a string — same wish, same celebration. */
export function seededRandom(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Cap particle count by device capability (mobile width or few CPU cores). */
export function particleCountForDevice(baseCount: number): number {
  const caps = motionTokens.celebration.particleCaps;
  let cap: number = caps.desktop;
  if (typeof window !== "undefined") {
    const cores = navigator.hardwareConcurrency ?? 4;
    if (window.innerWidth < 640 || cores <= 2) cap = caps.mobile;
    if (cores <= 1) cap = caps.lowCpu;
  }
  return Math.min(baseCount, cap);
}

export type RevealTiming = {
  /** Seconds between units (words or lines). Longer text reveals faster per unit. */
  stagger: number;
  /** Total reveal seconds, never above the motion-token maximum. */
  total: number;
  units: number;
};

/**
 * Algorithmic reveal timing: unit count drives the stagger so total time
 * stays bounded — longer messages reveal slightly faster per word.
 */
export function revealTiming(unitCount: number): RevealTiming {
  const { minUnitStagger, maxReveal } = motionTokens.celebration;
  const units = Math.max(unitCount, 1);
  const stagger = Math.max(minUnitStagger, maxReveal / units);
  return { stagger, total: Math.min(stagger * units, maxReveal), units };
}

/** Decay score for "most loved this week": loves / (ageHours + offset) ^ exponent. */
export function lovedScore(loves: number, createdAt: Date | string, now = new Date()): number {
  const ageHours = Math.max(
    0,
    (now.getTime() - new Date(createdAt).getTime()) / 3_600_000
  );
  return loves / Math.pow(ageHours + 2, 1.5);
}

/** One precomputed Framer Motion particle: keyframe arrays, deterministic per seed. */
export type ParticleSpec = {
  id: number;
  x: number[];
  y: number[];
  rotate: number[];
  opacity: number[];
  times: number[];
  delay: number;
  duration: number;
  size: number;
  shape: import("@/config/celebrations").ParticleShape;
  tint: string;
};

/**
 * Pure, deterministic particle keyframes for a preset + seed (wish id).
 * Gravity bends the arc: fast rise, peak, then a long fall. Times are shared
 * across x/y/rotate/opacity so Framer Motion can consume them directly.
 */
export function buildParticles(
  preset: CelebrationPreset,
  seed: string,
  count: number,
): ParticleSpec[] {
  const rand = seededRandom(`${seed}:${preset.id}`);
  const specs: ParticleSpec[] = [];
  const life = motionTokens.celebration.burstLife;
  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const distance = 70 + rand() * 240;
    const dx = Math.cos(angle) * distance;
    const peak = -(50 + rand() * 150);
    const fall = (90 + rand() * 170) * Math.max(preset.gravity, 0.4);
    const spin = (rand() - 0.5) * 540 * Math.max(preset.spin, 0.4);
    specs.push({
      id: i,
      x: [0, dx * 0.55, dx, dx * 1.05],
      y: [0, peak, fall, fall + 24],
      rotate: [0, spin * 0.5, spin, spin * 1.4],
      opacity: [0, 1, 1, 0],
      times: [0, 0.18, 0.78, 1],
      delay: rand() * 0.25,
      duration: life * (0.75 + rand() * 0.55),
      size: 4 + rand() * 7,
      shape: preset.shapes[i % preset.shapes.length] ?? "circles",
      tint: preset.palette[i % preset.palette.length] ?? "accent",
    });
  }
  return specs;
}
