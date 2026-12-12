"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

import {
  celebrationTints,
  type CelebrationPreset,
  type ParticleShape,
} from "@/config/celebrations";
import {
  particleCountForDevice,
  seededRandom,
} from "@/lib/celebration";
import { motionTokens, prefersReducedMotion } from "@/lib/motion";
import { resolveCssColor } from "@/lib/share-poster";

export type ParticleFieldHandle = { burst: () => void };

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  size: number;
  shape: ParticleShape;
  color: string;
  age: number;
  life: number;
  seedPhase: number;
};

// Tint resolution lives in lib/share-poster (resolveCssColor) — one probe
// implementation, shared with the poster engine instead of a second copy.

/**
 * Single-canvas particle field. Transform/opacity only, device-capped
 * counts, seeded per wish so the same wish always bursts the same way.
 * Pauses while the tab is hidden; the rAF loop is cancelled on unmount.
 */
export const ParticleField = forwardRef<
  ParticleFieldHandle,
  { preset: CelebrationPreset; seed: string; className?: string }
>(function ParticleField({ preset, seed, className }, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<{
    particles: Particle[];
    raf: number | null;
    last: number;
    colors: string[];
    /** Preset the cached colors belong to — re-resolve when it changes. */
    colorsForPresetId: string | null;
  }>({ particles: [], raf: null, last: 0, colors: [], colorsForPresetId: null });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
    };
    resize();
    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) observer.observe(canvas.parentElement);

    const onVisibility = () => {
      const state = stateRef.current;
      if (document.hidden && state.raf !== null) {
        cancelAnimationFrame(state.raf);
        state.raf = null;
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      const state = stateRef.current;
      if (state.raf !== null) cancelAnimationFrame(state.raf);
      state.raf = null;
      state.particles = [];
    };
  }, []);

  useImperativeHandle(ref, () => ({
    burst() {
      const canvas = canvasRef.current;
      if (!canvas || prefersReducedMotion()) return;
      const state = stateRef.current;
      // Bug fixed: colors were cached forever (`length === 0` guard), so the
      // first preset's palette stuck for every later preset on this mount.
      if (state.colorsForPresetId !== preset.id || state.colors.length === 0) {
        state.colors = preset.palette.map((key) => resolveCssColor(celebrationTints[key]));
        state.colorsForPresetId = preset.id;
      }
      // Stable per wish: seeded only by wish id + preset, so a replay of
      // the same wish produces the same burst shapes.
      const stable = seededRandom(`${seed}:${preset.id}`);
      const count = particleCountForDevice(preset.particleCount);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      const originX = w / 2;
      const originY = h * 0.32;
      const spreadRad = (preset.burstAngle * Math.PI) / 180;

      const particles: Particle[] = Array.from({ length: count }, () => {
        const angle = -Math.PI / 2 + (stable() - 0.5) * spreadRad;
        const speed = (2.2 + stable() * 4.2) * (h / 700 + 0.4);
        return {
          x: originX + (stable() - 0.5) * 40,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          rot: stable() * Math.PI * 2,
          vr: (stable() - 0.5) * 0.02 * preset.spin,
          size: 3 + stable() * 6,
          shape: preset.shapes[Math.floor(stable() * preset.shapes.length)] ?? "circles",
          color: state.colors[Math.floor(stable() * state.colors.length)] ?? "#888",
          age: 0,
          life: motionTokens.celebration.burstLife * (0.7 + stable() * 0.6),
          seedPhase: stable() * Math.PI * 2,
        };
      });
      state.particles = particles;
      state.last = performance.now();

      const tick = (now: number) => {
        const dt = Math.min((now - state.last) / 1000, 0.05);
        state.last = now;
        ctx.save();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.scale(dpr, dpr);
        const gravity = 320 * preset.gravity;
        let alive = 0;
        for (const p of state.particles) {
          p.age += dt;
          if (p.age >= p.life) continue;
          alive += 1;
          p.vy += gravity * dt;
          p.vx *= 0.99;
          p.vy *= 0.995;
          const driftX = Math.sin(p.seedPhase + p.age * 2.2) * 26 * preset.drift * dt;
          p.x += p.vx + driftX;
          p.y += p.vy;
          p.rot += p.vr * 60 * dt;
          const t = p.age / p.life;
          const alpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
          drawParticle(ctx, p, alpha);
        }
        ctx.restore();
        if (alive > 0 && !document.hidden) {
          state.raf = requestAnimationFrame(tick);
        } else {
          state.raf = null;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      };
      if (state.raf !== null) cancelAnimationFrame(state.raf);
      state.raf = requestAnimationFrame(tick);
    },
  }));

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={className ?? "pointer-events-none absolute inset-0 h-full w-full"}
    />
  );
});

function drawParticle(ctx: CanvasRenderingContext2D, p: Particle, alpha: number) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  ctx.fillStyle = p.color;
  const s = p.size;
  switch (p.shape) {
    case "paperStrips":
      ctx.fillRect(-s * 1.4, -s * 0.35, s * 2.8, s * 0.7);
      break;
    case "stars":
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? s : s * 0.4;
        const a = (i * Math.PI) / 4;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      break;
    case "petals":
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.9, s * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "diyaSparks":
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.3, s * 0.35, s * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "lanterns":
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.7, s * 0.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha)) * 0.35;
      ctx.beginPath();
      ctx.arc(0, 0, s * 1.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "snowDust":
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha)) * 0.7;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    default:
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2);
      ctx.fill();
  }
  ctx.restore();
}
