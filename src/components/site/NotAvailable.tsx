import Link from "next/link";
import { Gift } from "lucide-react";

import { Button } from "@/components/ui/button";
import { copy } from "@/config/copy";
import { routes } from "@/config/site";

/** Friendly "not available" state — used for private wishes opened by non-owners and (later) 404s. */
export function NotAvailable() {
  return (
    <div className="container-page flex min-h-[60vh] items-center justify-center py-16">
      <div className="max-w-md rounded-lg border border-border bg-card p-8 text-center shadow-card">
        <span className="mx-auto grid size-14 place-items-center rounded-lg bg-surface-muted text-primary">
          <Gift className="size-6" aria-hidden />
        </span>
        <h1 className="mt-5 font-display text-h2 text-foreground">{copy.notAvailable.title}</h1>
        <p className="mt-2 text-small leading-6 text-muted-foreground">{copy.notAvailable.body}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button asChild className="rounded-md">
            <Link href={routes.wishCreate}>{copy.notAvailable.cta}</Link>
          </Button>
          <Button asChild variant="outline" className="rounded-md">
            <Link href={routes.feed}>{copy.notAvailable.feedCta}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
