import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { copy } from "@/config/copy";
import { getCurrentSession } from "@/modules/safety/session";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({ page: "safety", path: "/safety" });

export const dynamic = "force-dynamic";

export default async function SafetyPage() {
  const session = await getCurrentSession();
  const ageConfirmedAt = (session?.user as { ageConfirmedAt?: string | null } | undefined)
    ?.ageConfirmedAt;

  return (
    <AppShell>
      <div className="container-page max-w-3xl py-12 sm:py-16">
        <div className="space-y-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-muted px-3 py-1 text-caption font-semibold text-muted-foreground">
            <ShieldCheck className="size-3.5 text-primary" aria-hidden />
            {copy.safetyPage.eyebrow}
          </span>
          <h1 className="text-balance font-display text-h1 text-foreground">
            {copy.safetyPage.title}
          </h1>
          <p className="text-pretty text-body leading-7 text-muted-foreground">
            {copy.safetyPage.intro}
          </p>
          {session?.user ? (
            <p className="text-small text-muted-foreground">
              {ageConfirmedAt
                ? copy.safetyHave.ageConfirmed
                : copy.safetyHave.ageNotConfirmed}
            </p>
          ) : null}
        </div>

        <div className="mt-10 space-y-8">
          {copy.safetyPage.sections.map((section) => (
            <section
              key={section.heading}
              className="rounded-lg border border-border bg-card p-6 shadow-card"
            >
              <h2 className="font-display text-h2 text-foreground">{section.heading}</h2>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-small leading-6 text-muted-foreground marker:text-primary">
                {section.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
