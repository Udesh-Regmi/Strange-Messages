"use client";

import { useRef, type ReactNode, type MouseEvent } from "react";
import { motion, useMotionValue, useSpring, useReducedMotion } from "framer-motion";

import { motionTokens } from "@/lib/motion";

/**
 * Small magnetic pull toward the cursor for a primary CTA.
 * Disabled on touch devices and for reduced motion. Pull is capped in motionTokens.
 */
export function Magnetic({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, motionTokens.spring.soft);
  const springY = useSpring(y, motionTokens.spring.soft);

  const onMove = (event: MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || reduceMotion) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const rect = el.getBoundingClientRect();
    const offsetX = event.clientX - (rect.left + rect.width / 2);
    const offsetY = event.clientY - (rect.top + rect.height / 2);
    const clamp = (value: number, max: number) => Math.max(-max, Math.min(max, value));
    x.set(clamp(offsetX * motionTokens.magnetic.strength, motionTokens.magnetic.maxPull));
    y.set(clamp(offsetY * motionTokens.magnetic.strength, motionTokens.magnetic.maxPull));
  };

  const onLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      style={{ x: springX, y: springY }}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className="inline-block"
    >
      {children}
    </motion.div>
  );
}
