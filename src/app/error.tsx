"use client";

import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { copy } from "@/config/copy";
import { routes } from "@/config/site";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app] route error", error);
  }, [error]);

  return (
    <div className="container-page flex min-h-[60vh] items-center justify-center py-16">
      <div className="max-w-md rounded-lg border border-border bg-card p-8 text-center shadow-card">
        <h1 className="font-display text-h2 text-foreground">{copy.errors.title}</h1>
        <p className="mt-2 text-small leading-6 text-muted-foreground">{copy.errors.body}</p>
        <div className="mt-6 flex justify-center gap-2">
          <Button type="button" className="rounded-md" onClick={reset}>
            {copy.errors.retry}
          </Button>
          <Button asChild variant="outline" className="rounded-md">
            <Link href={routes.home}>{copy.errors.home}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
