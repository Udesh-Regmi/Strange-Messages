import Link from "next/link";
import { ShieldCheck } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { copy } from "@/config/copy";
import { introFeatures, introFeatureIds } from "@/config/intros";
import { routes } from "@/config/site";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({ page: "help", path: "/help" });

export default function HelpPage() {
  const H = copy.helpPage;
  return (
    <main className="container-page py-10 sm:py-14">
      <p className="eyebrow-label text-primary">{H.eyebrow}</p>
      <h1 className="mt-3 text-balance font-display text-h1 text-foreground">{H.title}</h1>
      <p className="mt-3 max-w-xl text-pretty text-body leading-7 text-muted-foreground">{H.body}</p>

      <Accordion type="single" collapsible className="mx-auto mt-10 max-w-3xl">
        {introFeatureIds.map((id) => {
          const feature = introFeatures[id];
          const Icon = feature.icon;
          return (
            <AccordionItem key={id} value={id}>
              <AccordionTrigger>
                <span className="inline-flex items-center gap-2">
                  <Icon className="size-4 text-primary" aria-hidden />
                  {feature.title}
                </span>
              </AccordionTrigger>
              <AccordionContent>
                <ol className="space-y-3">
                  {feature.steps.map((step, index) => (
                    <li key={step.title} className="text-small leading-6 text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {index + 1}. {step.title}.
                      </span>{" "}
                      {step.text}
                    </li>
                  ))}
                </ol>
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>

      <section className="mx-auto mt-10 max-w-3xl rounded-lg border border-border bg-card p-6 shadow-card sm:p-8">
        <h2 className="flex items-center gap-2 font-display text-h2 text-foreground">
          <ShieldCheck className="size-6 text-primary" aria-hidden />
          {H.safetyHeading}
        </h2>
        <p className="mt-3 text-small leading-6 text-muted-foreground">{H.safetyBody}</p>
        <Button asChild variant="outline" className="mt-5 rounded-md">
          <Link href={routes.safety}>{H.safetyLink}</Link>
        </Button>
      </section>
    </main>
  );
}
