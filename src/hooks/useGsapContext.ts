"use client";

import { useEffect, type DependencyList, type RefObject } from "react";
import type { gsap as GsapsType } from "gsap";
import type { ScrollTrigger as ScrollTriggerType } from "gsap/ScrollTrigger";

import { prefersReducedMotion } from "@/lib/motion";

export type GsapContextApi = {
  gsap: typeof GsapsType;
  ScrollTrigger: typeof ScrollTriggerType;
  scope: HTMLElement;
};

type Setup = (api: GsapContextApi) => void;

/**
 * Creates a gsap.context scoped to `scopeRef` and always reverts it on
 * unmount. GSAP is lazy-loaded so pages that don't animate pay nothing.
 * Does nothing when the user prefers reduced motion.
 */
export function useGsapContext(
  scopeRef: RefObject<HTMLElement | null>,
  setup: Setup,
  deps: DependencyList = []
) {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope || prefersReducedMotion()) return;

    let cleanup: (() => void) | undefined;
    let cancelled = false;

    const init = async () => {
      const gsap = (await import("gsap")).gsap;
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      const context = gsap.context(() => {
        setup({ gsap, ScrollTrigger, scope });
      }, scope);

      cleanup = () => context.revert();
    };

    void init();
    return () => {
      cancelled = true;
      cleanup?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
