"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import Image from "next/image";
import { LazyMotion, domAnimation, m, AnimatePresence } from "framer-motion";
import { Mail, Music2, RotateCcw, SkipForward } from "lucide-react";

import { celebrationTints, type CelebrationPreset } from "@/config/celebrations";
import { copy } from "@/config/copy";
import { buildParticles, particleCountForDevice, type ParticleSpec } from "@/lib/celebration";
import { motionTokens, prefersReducedMotion } from "@/lib/motion";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Shared wish reveal for link + public views.
 * Typed reducer state machine:
 * sealed → opening → greeting → message (per paragraph) → photo → song → finale → settled.
 */
export type ExperiencePhase =
  | "sealed"
  | "opening"
  | "greeting"
  | "message"
  | "photo"
  | "song"
  | "finale"
  | "settled";

type ExperienceState = { phase: ExperiencePhase; paragraphIndex: number };
type ExperienceAction =
  | { type: "OPEN" }
  | { type: "OPENED" }
  | { type: "ADVANCE"; hasPhoto: boolean; hasSong: boolean; paragraphCount: number }
  | { type: "SKIP" }
  | { type: "REPLAY" }
  | { type: "FINALE_DONE" };

const initialState: ExperienceState = { phase: "sealed", paragraphIndex: 0 };

function nextAfterMessage(hasPhoto: boolean, hasSong: boolean): ExperiencePhase {
  if (hasPhoto) return "photo";
  if (hasSong) return "song";
  return "finale";
}

function reducer(state: ExperienceState, action: ExperienceAction): ExperienceState {
  switch (action.type) {
    case "OPEN":
      return state.phase === "sealed" ? { phase: "opening", paragraphIndex: 0 } : state;
    case "OPENED":
      return state.phase === "opening" ? { phase: "greeting", paragraphIndex: 0 } : state;
    case "ADVANCE": {
      if (state.phase === "greeting") return { phase: "message", paragraphIndex: 0 };
      if (state.phase === "message") {
        if (state.paragraphIndex < action.paragraphCount - 1) {
          return { phase: "message", paragraphIndex: state.paragraphIndex + 1 };
        }
        return { phase: nextAfterMessage(action.hasPhoto, action.hasSong), paragraphIndex: state.paragraphIndex };
      }
      if (state.phase === "photo") {
        return { phase: action.hasSong ? "song" : "finale", paragraphIndex: state.paragraphIndex };
      }
      if (state.phase === "song") return { phase: "finale", paragraphIndex: state.paragraphIndex };
      return state;
    }
    case "SKIP":
      return { phase: "settled", paragraphIndex: action.type === "SKIP" ? Number.MAX_SAFE_INTEGER : 0 };
    case "REPLAY":
      return { phase: "sealed", paragraphIndex: 0 };
    case "FINALE_DONE":
      return state.phase === "finale" ? { phase: "settled", paragraphIndex: state.paragraphIndex } : state;
    default:
      return state;
  }
}

export type WishExperienceProps = {
  /** Server-resolved preset (client never needs raw occasion/relationship here). */
  preset: CelebrationPreset;
  seed: string;
  paragraphs: string[];
  greeting: ReactNode;
  photo?: { src: string; alt: string };
  songNote?: string;
  /** Finale actions (Love / Save / Share / Reply / Report …), rendered when settled. */
  actions?: ReactNode;
  /** Fired once when the reveal settles (skip or finale) — metrics beacon. */
  onSettled?: () => void;
  className?: string;
};

function shapeStyle(spec: ParticleSpec): CSSProperties {
  const base: CSSProperties = {
    backgroundColor: celebrationTints[spec.tint as keyof typeof celebrationTints] ?? celebrationTints.accent,
  };
  switch (spec.shape) {
    case "paperStrips":
      return { ...base, width: spec.size * 2, height: spec.size * 0.55, borderRadius: 2 };
    case "petals":
      return { ...base, width: spec.size, height: spec.size * 1.5, borderRadius: "80% 0 80% 0" };
    case "stars":
      return {
        ...base,
        width: spec.size * 1.4,
        height: spec.size * 1.4,
        clipPath: "polygon(50% 0%, 62% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 38% 35%)",
      };
    case "lanterns":
      return { ...base, width: spec.size, height: spec.size * 1.3, borderRadius: "999px 999px 999px 999px" };
    default:
      return { ...base, width: spec.size, height: spec.size, borderRadius: 999 };
  }
}

function ParticleBurst({ particles }: { particles: ParticleSpec[] }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-visible" aria-hidden>
      {particles.map((spec) => (
        <m.span
          key={spec.id}
          className="absolute left-1/2 top-1/3 block"
          style={shapeStyle(spec)}
          initial={{ x: 0, y: 0, rotate: 0, opacity: 0 }}
          animate={{ x: spec.x, y: spec.y, rotate: spec.rotate, opacity: spec.opacity }}
          transition={{ duration: spec.duration, delay: spec.delay, times: spec.times, ease: "easeOut" }}
        />
      ))}
    </div>
  );
}

/** Plain readable wish — used when animation fails (ErrorBoundary fallback) and for settled content. */
export function StaticWishContent({
  greeting,
  paragraphs,
  photo,
  songNote,
}: {
  greeting: ReactNode;
  paragraphs: string[];
  photo?: { src: string; alt: string };
  songNote?: string;
}) {
  return (
    <div className="space-y-5">
      {greeting}
      {paragraphs.map((paragraph, index) => (
        <p key={index} className="whitespace-pre-wrap text-body leading-8 text-foreground/90">
          {paragraph}
        </p>
      ))}
      {photo ? (
        <div className="relative h-72 overflow-hidden rounded-lg border border-border bg-surface-muted">
          <Image src={photo.src} alt={photo.alt} fill priority sizes="(max-width: 768px) 100vw, 768px" className="object-cover" />
        </div>
      ) : null}
      {songNote ? (
        <p className="inline-flex items-center gap-2 text-small text-muted-foreground">
          <Music2 className="size-4 text-primary" aria-hidden />
          <span>
            {copy.linkWish.songNoteLabel}: <span className="text-foreground">{songNote}</span>
          </span>
        </p>
      ) : null}
    </div>
  );
}

export function WishExperience({
  preset,
  seed,
  paragraphs,
  greeting,
  photo,
  songNote,
  actions,
  onSettled,
  className,
}: WishExperienceProps) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [mounted, setMounted] = useState(false);
  const [hidden, setHidden] = useState(false);
  const focusRef = useRef<HTMLDivElement>(null);
  const reduced = useMemo(() => prefersReducedMotion(), []);
  const hasPhoto = Boolean(photo);
  const hasSong = Boolean(songNote);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Opening timer (paused while hidden via effect cleanup).
  useEffect(() => {
    if (state.phase !== "opening" || hidden) return;
    if (reduced) {
      dispatch({ type: "OPENED" });
      return;
    }
    const timer = window.setTimeout(
      () => dispatch({ type: "OPENED" }),
      motionTokens.celebration.intro * 1000,
    );
    return () => window.clearTimeout(timer);
  }, [state.phase, hidden, reduced]);

  // Finale timer → settled.
  useEffect(() => {
    if (state.phase !== "finale" || hidden) return;
    const ms = reduced
      ? motionTokens.duration.slow * 1000
      : (motionTokens.celebration.burstLife + 0.9) * 1000;
    const timer = window.setTimeout(() => dispatch({ type: "FINALE_DONE" }), ms);
    return () => window.clearTimeout(timer);
  }, [state.phase, hidden, reduced]);

  // Move focus to each new step for keyboard / screen-reader users.
  useEffect(() => {
    if (state.phase === "sealed") return;
    focusRef.current?.focus({ preventScroll: true });
  }, [state.phase, state.paragraphIndex]);

  const particles = useMemo<ParticleSpec[]>(() => {
    if (!mounted || reduced || state.phase !== "finale") return [];
    return buildParticles(preset, seed, particleCountForDevice(preset.particleCount));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, reduced, state.phase, preset, seed]);

  const settledFired = useRef(false);
  useEffect(() => {
    if (state.phase === "settled" && !settledFired.current) {
      settledFired.current = true;
      onSettled?.();
    }
    if (state.phase === "sealed") settledFired.current = false;
  }, [state.phase, onSettled]);

  const advance = useCallback(() => {
    dispatch({ type: "ADVANCE", hasPhoto, hasSong, paragraphCount: paragraphs.length });
  }, [hasPhoto, hasSong, paragraphs.length]);

  const skip = useCallback(() => dispatch({ type: "SKIP" }), []);
  const replay = useCallback(() => dispatch({ type: "REPLAY" }), []);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Enter" && event.key !== " ") return;
    const target = event.target as HTMLElement;
    if (target.closest("button, a, input, textarea")) return;
    event.preventDefault();
    if (state.phase === "sealed") dispatch({ type: "OPEN" });
    else advance();
  }

  const visibleParagraphs =
    state.phase === "settled"
      ? paragraphs
      : paragraphs.slice(0, state.paragraphIndex + 1);
  const showGreeting = state.phase !== "sealed" && state.phase !== "opening";
  const showPhoto =
    hasPhoto &&
    (["photo", "song", "finale", "settled"].includes(state.phase));
  const showSong = hasSong && (["song", "finale", "settled"].includes(state.phase));
  const isInteractive = ["greeting", "message", "photo", "song"].includes(state.phase);

  return (
    <LazyMotion features={domAnimation}>
      <div className={cn("relative", className)}>
        {state.phase === "finale" ? (
          <m.div
            aria-hidden
            className="pointer-events-none absolute -inset-8 -z-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              background:
                "radial-gradient(ellipse at center, hsl(var(--brass) / 0.16) 0%, transparent 65%)",
            }}
          />
        ) : null}

        <div
          ref={focusRef}
          tabIndex={-1}
          onKeyDown={onKeyDown}
          onClick={isInteractive ? advance : undefined}
          className={cn(
            "relative overflow-hidden rounded-lg border border-border bg-card shadow-card outline-none",
            isInteractive && "cursor-pointer",
          )}
          aria-live="polite"
        >
          {state.phase !== "sealed" && state.phase !== "settled" ? (
            <div className="absolute right-3 top-3 z-10">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-md bg-card/90"
                onClick={(event) => {
                  event.stopPropagation();
                  skip();
                }}
                aria-label={copy.wishExperience.skip}
              >
                <SkipForward className="size-3.5" aria-hidden />
                {copy.wishExperience.skip}
              </Button>
            </div>
          ) : null}

          <AnimatePresence mode="wait">
            {state.phase === "sealed" ? (
              <m.button
                key="sealed"
                type="button"
                onClick={() => dispatch({ type: "OPEN" })}
                className="flex w-full flex-col items-center gap-4 px-6 py-16 text-center"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -motionTokens.distance.base }}
                transition={{ duration: motionTokens.duration.base }}
                aria-label={copy.wishExperience.tapToOpen}
              >
                <span className="grid size-16 place-items-center rounded-full bg-surface-muted text-primary">
                  <Mail className="size-7" aria-hidden />
                </span>
                <span className="font-display text-h2 text-foreground">{copy.wishExperience.tapToOpen}</span>
                <span className="hairline-brass w-16" aria-hidden />
                <span className="text-caption text-muted-foreground">{copy.wishExperience.advance}</span>
              </m.button>
            ) : (
              <m.div
                key="open"
                className="p-6 sm:p-9"
                initial={{ opacity: 0, y: reduced ? 0 : motionTokens.distance.base }}
                animate={
                  state.phase === "opening"
                    ? { opacity: 1, y: -motionTokens.distance.sm, scale: 1.01 }
                    : { opacity: 1, y: 0, scale: 1 }
                }
                transition={{ duration: motionTokens.duration.slow, ease: [...motionTokens.ease.out] }}
              >
                <div className="space-y-5">
                  {state.phase === "opening" ? (
                    <p className="py-10 text-center text-small text-muted-foreground" role="status">
                      {copy.wishExperience.opening}
                    </p>
                  ) : (
                    <>
                      {showGreeting ? <div>{greeting}</div> : null}

                      {visibleParagraphs.map((paragraph, index) => (
                        <m.p
                          key={`${index}-${paragraph}`}
                          className="whitespace-pre-wrap text-body leading-8 text-foreground/90"
                          initial={{ opacity: 0, y: reduced ? 0 : motionTokens.distance.sm }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: motionTokens.duration.base, ease: [...motionTokens.ease.out] }}
                        >
                          {paragraph}
                        </m.p>
                      ))}

                      {showPhoto && photo ? (
                        <m.div
                          className="relative h-72 overflow-hidden rounded-lg border border-border bg-surface-muted"
                          initial={{ clipPath: "inset(0 0 100% 0)" }}
                          animate={{ clipPath: "inset(0 0 0% 0)" }}
                          transition={{ duration: motionTokens.duration.slow, ease: [...motionTokens.ease.out] }}
                        >
                          <Image src={photo.src} alt={photo.alt} fill priority sizes="(max-width: 768px) 100vw, 768px" className="object-cover" />
                        </m.div>
                      ) : null}

                      {showSong && songNote ? (
                        <m.p
                          className="inline-flex items-center gap-2 text-small text-muted-foreground"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: motionTokens.duration.base }}
                        >
                          <Music2 className="size-4 text-primary" aria-hidden />
                          <span>
                            {copy.linkWish.songNoteLabel}: <span className="text-foreground">{songNote}</span>
                          </span>
                        </m.p>
                      ) : null}

                      {state.phase === "message" ? (
                        <div className="flex items-center justify-between pt-1">
                          <div className="flex gap-1.5" aria-hidden>
                            {paragraphs.map((_, index) => (
                              <span
                                key={index}
                                className={cn(
                                  "size-2 rounded-full",
                                  index <= state.paragraphIndex ? "bg-primary" : "bg-border",
                                )}
                              />
                            ))}
                          </div>
                          <p className="text-caption text-muted-foreground">
                            {copy.wishExperience.partOf(state.paragraphIndex + 1, paragraphs.length)} ·{" "}
                            {copy.wishExperience.advance}
                          </p>
                        </div>
                      ) : null}
                    </>
                  )}
                </div>

                {state.phase === "finale" ? <ParticleBurst particles={particles} /> : null}

                {state.phase === "settled" ? (
                  <div className="mt-7 flex flex-wrap items-center gap-2 border-t border-border pt-5">
                    <Button type="button" variant="outline" className="rounded-md" onClick={replay}>
                      <RotateCcw className="size-4" aria-hidden />
                      {copy.wishExperience.replay}
                    </Button>
                    {actions}
                  </div>
                ) : null}
              </m.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </LazyMotion>
  );
}

export default WishExperience;
