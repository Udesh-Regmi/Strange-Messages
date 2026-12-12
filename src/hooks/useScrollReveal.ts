"use client";

import type { RefObject } from "react";

import { useGsapContext } from "@/hooks/useGsapContext";
import { distanceDelay, motionTokens } from "@/lib/motion";

/**
 * Scroll reveals for elements marked with data attributes:
 * - `[data-reveal]`          single element fade-up
 * - `[data-reveal-group]`    children stagger by distance from the group center
 *                            (algorithmic: delay = distance × stagger constant)
 * - `[data-parallax]`        subtle yPercent parallax while scrolling
 * All values come from motionTokens. Reduced motion: hook is a no-op.
 */
export function useScrollReveal(scopeRef: RefObject<HTMLElement | null>) {
  useGsapContext(scopeRef, ({ gsap, scope }) => {
    const { distance, duration, viewport, stagger } = motionTokens;

    gsap.utils.toArray<HTMLElement>("[data-reveal]", scope).forEach((element) => {
      gsap.fromTo(
        element,
        { y: distance.lg, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: duration.slow,
          ease: "power3.out",
          scrollTrigger: { trigger: element, start: viewport.trigger, once: true },
        }
      );
    });

    gsap.utils.toArray<HTMLElement>("[data-reveal-group]", scope).forEach((group) => {
      const children = Array.from(group.children) as HTMLElement[];
      if (children.length === 0) return;

      const groupRect = group.getBoundingClientRect();
      const centerX = groupRect.left + groupRect.width / 2;
      const centerY = groupRect.top + groupRect.height / 2;

      children.forEach((child) => {
        const rect = child.getBoundingClientRect();
        const dx = rect.left + rect.width / 2 - centerX;
        const dy = rect.top + rect.height / 2 - centerY;
        const distancePx = Math.hypot(dx, dy);
        const delay = Math.min(
          distanceDelay(distancePx),
          stagger.maxDelay
        );

        gsap.fromTo(
          child,
          { y: distance.base, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: duration.base,
            delay,
            ease: "power2.out",
            scrollTrigger: { trigger: group, start: viewport.trigger, once: true },
          }
        );
      });
    });

    gsap.utils.toArray<HTMLElement>("[data-parallax]", scope).forEach((element) => {
      gsap.fromTo(
        element,
        { yPercent: -motionTokens.parallax.yPercent / 2 },
        {
          yPercent: motionTokens.parallax.yPercent / 2,
          ease: "none",
          scrollTrigger: {
            trigger: element,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        }
      );
    });
  });
}
