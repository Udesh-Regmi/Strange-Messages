"use client";

import { useEffect, useRef } from "react";

import { motionTokens, prefersReducedMotion } from "@/lib/motion";

/** Counts up to `value` when it enters the viewport (GSAP). Static value for reduced motion / no JS. */
export function CountUp({
  value,
  prefix = "",
  suffix = "",
  className,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;

    const run = async () => {
      const gsap = (await import("gsap")).gsap;
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      const state = { current: 0 };
      const tween = gsap.to(state, {
        current: value,
        duration: motionTokens.duration.countUp,
        ease: "power2.out",
        scrollTrigger: { trigger: el, start: motionTokens.viewport.trigger, once: true },
        onUpdate: () => {
          el.textContent = `${prefix}${Math.round(state.current).toLocaleString()}${suffix}`;
        },
      });
      cleanup = () => {
        tween.scrollTrigger?.kill();
        tween.kill();
      };
    };
    void run();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [prefix, suffix, value]);

  return (
    <span ref={ref} className={className}>
      {`${prefix}${value.toLocaleString()}${suffix}`}
    </span>
  );
}
