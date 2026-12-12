"use client";

import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import type { ReactNode, PointerEvent } from "react";

import { useEffectsEnabled, effectIntensity } from "@/hooks/useEffectsEnabled";
import { motionTokens } from "@/lib/motion";
import { cn } from "@/lib/utils";

type TiltCardProps = {
  children: ReactNode;
  className?: string;
};

/**
 * Card hover: small tilt (max from motion.ts), cursor spotlight and a slow
 * monochrome sheen. Inert when effects are gated off. Transform/opacity only.
 */
export function TiltCard({ children, className }: TiltCardProps) {
  const enabled = useEffectsEnabled();
  const intensity = effectIntensity(enabled);
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const rotateX = useSpring(useTransform(py, (v) => (0.5 - v) * 2 * motionTokens.effects.tiltMax * intensity), {
    stiffness: 180,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(px, (v) => (v - 0.5) * 2 * motionTokens.effects.tiltMax * intensity), {
    stiffness: 180,
    damping: 22,
  });

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!enabled) return;
    const rect = event.currentTarget.getBoundingClientRect();
    px.set((event.clientX - rect.left) / rect.width);
    py.set((event.clientY - rect.top) / rect.height);
    event.currentTarget.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty("--my", `${event.clientY - rect.top}px`);
  }

  function onPointerLeave(event: PointerEvent<HTMLDivElement>) {
    px.set(0.5);
    py.set(0.5);
    event.currentTarget.style.setProperty("--mx", "50%");
    event.currentTarget.style.setProperty("--my", "50%");
  }

  return (
    <motion.div
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      style={{ rotateX, rotateY, transformPerspective: 900 }}
      className={cn("group relative", className)}
    >
      {children}
      {enabled ? (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: `radial-gradient(${motionTokens.effects.spotlightRadius}px circle at var(--mx, 50%) var(--my, 50%), rgb(255 255 255 / 0.14), transparent 65%)`,
          }}
        />
      ) : null}
    </motion.div>
  );
}
