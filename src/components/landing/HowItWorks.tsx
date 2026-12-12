"use client";

import { useRef } from "react";

import { landingSteps } from "@/config/copy";
import { useCopy } from "@/components/i18n/LanguageProvider";
import { useGsapContext } from "@/hooks/useGsapContext";
import { effectsConfig, motionTokens } from "@/lib/motion";

/**
 * Pinned "How it works" story (GSAP ScrollTrigger, scrubbed).
 * Desktop + effects-on only; everywhere else it is a plain static grid.
 * All motion values come from motion.ts.
 */
export function HowItWorks() {
  const t = useCopy();
  const rootRef = useRef<HTMLElement>(null);

  useGsapContext(rootRef, ({ gsap, scope }) => {
    if (effectsConfig.level === "off") return;
    if (!window.matchMedia("(min-width: 768px)").matches) return;

    const steps = gsap.utils.toArray<HTMLElement>(".hiw-step", scope);
    const progress = scope.querySelector<HTMLElement>(".hiw-progress");
    if (steps.length === 0) return;

    gsap.set(steps, { opacity: 0.25, y: motionTokens.distance.base });
    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: scope,
        start: "top top",
        end: "+=120%",
        pin: true,
        scrub: true,
      },
    });
    steps.forEach((step, index) => {
      timeline.to(
        step,
        { opacity: 1, y: 0, duration: motionTokens.duration.base, ease: "power2.out" },
        index,
      );
      if (progress) {
        timeline.to(progress, { scaleX: (index + 1) / steps.length, duration: motionTokens.duration.base }, index);
      }
    });
  });

  return (
    <section ref={rootRef} className="border-y border-border bg-surface-muted py-20 sm:py-24" aria-label={t.landing.stepsTitle}>
      <div className="container-page">
        <p className="eyebrow-label text-primary">{t.landing.stepsEyebrow}</p>
        <h2 className="mt-3 text-balance font-display text-h1 text-foreground">{t.landing.stepsTitle}</h2>
        <p className="mt-3 max-w-xl text-pretty text-body leading-7 text-muted-foreground">{t.landing.stepsBody}</p>

        <div className="mt-10 h-px w-full bg-border" aria-hidden>
          <div className="hiw-progress hairline-brass h-full w-full origin-left scale-x-0" />
        </div>

        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {landingSteps.map((step) => (
            <li
              key={step.number}
              className="hiw-step rounded-lg border border-border bg-card p-6 shadow-card"
            >
              <p className="font-display text-h2 text-primary" aria-hidden>
                {step.number}
              </p>
              <h3 className="mt-3 text-h3 font-semibold text-foreground">{step.title}</h3>
              <p className="mt-2 text-small leading-6 text-muted-foreground">{step.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
