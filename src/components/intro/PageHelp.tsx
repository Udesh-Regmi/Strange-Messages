"use client";

import { useState } from "react";
import { CircleHelp } from "lucide-react";

import { FeatureIntro } from "@/components/intro/FeatureIntro";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { IntroFeatureId } from "@/config/intros";
import { copy } from "@/config/copy";

/** Small "?" in a page header that reopens that page's intro. */
export function PageHelp({ feature }: { feature: IntroFeatureId }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-8 shrink-0 rounded-full"
              onClick={() => setOpen(true)}
              aria-label={copy.introsHelp.whatIsThis}
            >
              <CircleHelp className="size-4" aria-hidden />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{copy.introsHelp.whatIsThis}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <FeatureIntro feature={feature} open={open} onOpenChange={setOpen} markOnClose={false} />
    </>
  );
}
