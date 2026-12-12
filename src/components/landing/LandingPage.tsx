"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  EyeOff,
  Flag,
  Hand,
  Heart,
  Link2,
  Lock,
  MessageCircleHeart,
  ShieldCheck,
  Users,
} from "lucide-react";

import { WishPreviewCard } from "@/components/wishes/WishPreviewCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Skeleton } from "@/components/ui/skeleton";
import { copy, landingFaq, landingFeatures } from "@/config/copy";
import { routes, siteConfig } from "@/config/site";
import { wishFeatures } from "@/config/celebrations";
import { sampleMessages, showcaseWishes } from "@/config/showcase";
import { useWishes } from "@/hooks/use-wishes";
import { useCopy } from "@/components/i18n/LanguageProvider";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { TiltCard } from "@/components/effects/TiltCard";
import { Magnetic } from "@/components/motion/Magnetic";
import { PhraseStrip } from "@/components/motion/PhraseStrip";
import { SplitWords } from "@/components/motion/SplitWords";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { fadeUp, staggerContainer } from "@/lib/motion";
import { cn } from "@/lib/utils";

function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
}: {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "center" | "left";
}) {
  return (
    <div data-reveal className={cn("max-w-2xl space-y-4", align === "center" && "mx-auto text-center")}>
      <p className="text-caption font-semibold uppercase tracking-[0.18em] text-primary">
        {eyebrow}
      </p>
      <h2 className="text-balance font-display text-h1 text-foreground">{title}</h2>
      {description && (
        <p className="text-pretty text-body leading-7 text-muted-foreground">{description}</p>
      )}
    </div>
  );
}

function HeroVisual() {
  const t = useCopy();
  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-none">
      <TiltCard className="relative z-10 ml-auto w-[86%] rounded-lg border border-border bg-card p-3 shadow-card sm:w-[78%]">
        <WishPreviewCard wish={showcaseWishes[0]} priority className="shadow-none" />
      </TiltCard>

      <div className="absolute -left-2 top-10 hidden w-56 rounded-lg border border-border bg-card p-4 shadow-card sm:block lg:-left-8">
        <div className="flex items-center gap-2 text-caption font-medium text-muted-foreground">
          <span className="grid size-7 place-items-center rounded-full bg-surface-muted text-primary">
            <MessageCircleHeart className="size-3.5" aria-hidden />
          </span>
          {t.landing.heroVisual.newMessageLabel}
        </div>
        <p className="mt-3 text-small leading-6 text-foreground">
          &ldquo;{sampleMessages[0].content}&rdquo;
        </p>
        <p className="mt-3 text-caption text-muted-foreground">{sampleMessages[0].time}</p>
      </div>

      <div className="absolute -bottom-6 left-0 hidden w-60 rounded-lg border border-border bg-card p-4 shadow-card sm:block lg:-left-4">
        <div className="flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-full bg-surface-muted text-primary">
            <Heart className="size-4" aria-hidden />
          </span>
          <div>
            <p className="text-small font-semibold text-foreground">
              {t.landing.heroVisual.wishOpenedTitle}
            </p>
            <p className="text-caption text-muted-foreground">
              {t.landing.heroVisual.wishOpenedBody}
            </p>
          </div>
          <span className="ml-auto size-2 rounded-full bg-success" aria-hidden />
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const t = useCopy();
  const rootRef = useRef<HTMLDivElement>(null);
  useScrollReveal(rootRef);
  const { wishes, isLoading } = useWishes({ limit: 6, sort: "new" });
  const { wishes: lovedWishes } = useWishes({ limit: 1, sort: "loved" });
  const displayedWishes = wishes.length > 0 ? wishes.slice(0, 3) : showcaseWishes;
  const wishOfTheWeek =
    wishFeatures.wishOfTheWeek && lovedWishes.length > 0 ? lovedWishes[0] : null;

  return (
    <div ref={rootRef} className="overflow-hidden">
      <section className="bg-background">
        <div className="container-page grid items-center gap-14 py-16 sm:py-24 lg:grid-cols-[1.05fr_0.95fr] lg:py-28">
          <motion.div
            initial="hidden"
            animate="show"
            variants={staggerContainer}
            className="space-y-7"
          >
            <motion.div variants={fadeUp}>
              <Badge variant="outline" className="rounded-full px-3 py-1.5 text-caption">
                {t.landing.heroEyebrow}
              </Badge>
            </motion.div>

            <motion.h1
              variants={staggerContainer}
              className="text-balance font-display text-display leading-[1.05] text-foreground"
            >
              <SplitWords text={t.landing.heroTitleLine1} />
              <span className="mt-2 block">
                <SplitWords text={t.landing.heroTitleLine2} />
              </span>
            </motion.h1>

            <motion.p variants={fadeUp} className="max-w-xl text-pretty text-body leading-8 text-muted-foreground">
              {t.landing.heroBody}
            </motion.p>

            <motion.div variants={fadeUp} className="flex flex-col gap-3 sm:flex-row">
              <Magnetic>
                <Button asChild size="lg" className="rounded-md px-6">
                  <Link href={routes.dashboard}>
                    {t.landing.heroPrimaryCta}
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </Button>
              </Magnetic>
              <Button asChild size="lg" variant="outline" className="rounded-md px-6">
                <Link href={routes.feed}>
                  {t.landing.heroSecondaryCta}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </Button>
            </motion.div>

            <motion.ul variants={fadeUp} className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-small text-muted-foreground">
              {t.landing.trustPoints.map((point) => (
                <li key={point} className="inline-flex items-center gap-2">
                  <BadgeCheck className="size-4 text-success" aria-hidden />
                  {point}
                </li>
              ))}
            </motion.ul>
          </motion.div>

          <motion.div variants={fadeUp} initial="hidden" animate="show" data-parallax>
            <HeroVisual />
          </motion.div>
        </div>
      </section>

      <div className="border-y border-border bg-surface-muted py-4 text-caption font-medium uppercase tracking-[0.16em] text-muted-foreground">
        <PhraseStrip phrases={t.landing.phrases} />
      </div>

      <section className="container-page py-20 sm:py-24">
        <SectionHeading
          eyebrow={t.landing.featuresEyebrow}
          title={t.landing.featuresTitle}
          description={t.landing.featuresBody}
        />

        <div data-reveal-group className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {landingFeatures.map(({ title, description, icon: Icon }) => (
            <div
              key={title}
              className="rounded-lg border border-border bg-card p-6 shadow-card card-hover"
            >
              <div className="mb-5 grid size-11 place-items-center rounded-lg border border-border bg-surface-muted text-primary">
                <Icon className="size-5" aria-hidden />
              </div>
              <h3 className="text-h3 font-semibold text-foreground">{title}</h3>
              <p className="mt-2 text-small leading-6 text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>
      </section>

      <HowItWorks />

      <section className="border-y border-border bg-surface-muted py-20 sm:py-24">
        <div className="container-page">
          <SectionHeading
            eyebrow={t.landingSections.conversation.eyebrow}
            title={t.landingSections.conversation.title}
            description={t.landingSections.conversation.body}
          />

          <div data-reveal-group className="mx-auto mt-12 max-w-2xl space-y-3">
            {t.landingSections.conversation.turns.map((turn, index) => (
              <div
                key={index}
                className={
                  turn.speaker === "question"
                    ? "max-w-[85%] rounded-lg rounded-bl-sm border border-border bg-card p-4 shadow-card"
                    : "ml-auto max-w-[85%] rounded-lg rounded-br-sm bg-primary/10 p-4"
                }
              >
                <p className="text-small leading-6 text-foreground">{turn.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-20 sm:py-24">
        <SectionHeading
          eyebrow={t.landingSections.visibilityChoice.eyebrow}
          title={t.landingSections.visibilityChoice.title}
          description={t.landingSections.visibilityChoice.body}
        />
        <div data-reveal-group className="mt-12 grid gap-5 md:grid-cols-3">
          {t.wishVisibility.options.map((option, index) => {
            const Icon = index === 0 ? Lock : index === 1 ? Link2 : Users;
            return (
              <div
                key={option.id}
                className="rounded-lg border border-border bg-card p-6 shadow-card card-hover"
              >
                <span className="mb-4 grid size-11 place-items-center rounded-lg border border-border bg-surface-muted text-primary">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="text-h3 font-semibold text-foreground">{option.label}</h3>
                <p className="mt-2 text-small leading-6 text-muted-foreground">
                  {option.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="border-y border-border bg-surface-muted py-20 sm:py-24">
        <div className="container-page">
          <SectionHeading
            eyebrow={t.landingSections.safetyPromise.eyebrow}
            title={t.landingSections.safetyPromise.title}
            description={t.landingSections.safetyPromise.body}
          />
          <div data-reveal-group className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {t.landingSections.safetyPromise.points.map((point, index) => {
              const Icon = [ShieldCheck, Flag, EyeOff, Hand][index] ?? ShieldCheck;
              return (
                <div key={point.title} className="rounded-lg border border-border bg-card p-6 shadow-card">
                  <span className="mb-4 grid size-10 place-items-center rounded-lg border border-border bg-surface-muted text-primary">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="text-base font-semibold text-foreground">{point.title}</h3>
                  <p className="mt-2 text-small leading-6 text-muted-foreground">{point.body}</p>
                </div>
              );
            })}
          </div>
          <div data-reveal className="mt-10 text-center">
            <Button asChild variant="outline" className="rounded-md">
              <Link href={routes.safety}>
                {t.landingSections.safetyPromise.link}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="container-page py-20 sm:py-24">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            align="left"
            eyebrow={t.landing.showcaseEyebrow}
            title={t.landing.showcaseTitle}
            description={t.landing.showcaseBody}
          />
          <Button asChild variant="ghost" className="w-fit rounded-md text-primary hover:bg-surface-muted">
            <Link href={routes.feed}>
              {t.landing.showcaseSeeAll}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Button>
        </div>

        <div data-reveal-group className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {isLoading
            ? Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="overflow-hidden rounded-lg border border-border bg-card">
                  <Skeleton className="h-52 w-full rounded-none" />
                  <div className="space-y-3 p-5">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-4/5" />
                  </div>
                </div>
              ))
            : displayedWishes.map((wish, index) => (
                <WishPreviewCard key={wish.publicId} wish={wish} priority={index === 0} />
              ))}
        </div>

        {wishOfTheWeek && (
          <div data-reveal className="mt-12 grid items-center gap-6 rounded-lg border border-border bg-card p-6 shadow-card sm:p-8 lg:grid-cols-[1fr_1.2fr]">
            <div>
              <p className="text-caption font-semibold uppercase tracking-[0.18em] text-primary">
                Wish of the week
              </p>
              <p className="mt-2 max-w-md text-small leading-6 text-muted-foreground">
                The most loved community wish this week, picked by the same gentle score the feed uses.
              </p>
              <Button asChild variant="ghost" className="mt-4 w-fit rounded-md px-0 text-primary hover:bg-transparent hover:underline">
                <Link href={routes.publicWish(wishOfTheWeek.publicId)}>
                  Open this wish
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </Button>
            </div>
            <WishPreviewCard wish={wishOfTheWeek} />
          </div>
        )}
      </section>

      <section className="container-page pb-20 sm:pb-24">
        <div data-reveal className="grid gap-10 rounded-lg border border-border bg-card p-6 shadow-card sm:p-10 lg:grid-cols-[1fr_1.15fr] lg:gap-12">
          <SectionHeading
            align="left"
            eyebrow={t.landing.faqEyebrow}
            title={t.landing.faqTitle}
            description={t.landing.faqBody}
          />
          <Accordion type="single" collapsible className="w-full">
            {landingFaq.map((item) => (
              <AccordionItem key={item.id} value={item.id}>
                <AccordionTrigger className="text-left text-sm font-medium hover:text-primary">
                  {item.question}
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-6 text-muted-foreground">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      <section className="container-page pb-24">
        <div className="rounded-lg bg-foreground px-6 py-14 text-center text-background sm:px-12">
          <div className="mx-auto max-w-2xl space-y-5">
            <p className="text-caption font-semibold uppercase tracking-[0.18em] text-background/60">
              {t.landing.finalEyebrow}
            </p>
            <h2 className="text-balance font-display text-h1">{t.landing.finalTitle}</h2>
            <p className="text-pretty text-small leading-7 text-background/75 sm:text-body">
              {t.landing.finalBody}
            </p>
            <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
              <Button asChild size="lg" className="rounded-md bg-background px-6 text-foreground hover:bg-background/90">
                <Link href={routes.dashboard}>
                  {t.landing.finalPrimaryCta}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-md border-background/30 bg-transparent px-6 text-background hover:bg-background/10 hover:text-background"
              >
                <Link href={routes.support}>{t.landing.finalSecondaryCta}</Link>
              </Button>
            </div>
            <p className="pt-2 text-caption text-background/60">
              {t.landing.finalNote} · {siteConfig.name}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
