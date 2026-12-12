import { RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { copy } from "@/config/copy";

/**
 * The one error state — with retry. Adopting this kills the
 * "silent catch → looks empty" pattern where a network failure was
 * indistinguishable from having no content.
 */
export function ErrorState({
  message,
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-card p-10 text-center" role="alert">
      <p className="text-sm text-muted-foreground">
        {message ?? "Could not load this right now. Please try again."}
      </p>
      {onRetry ? (
        <Button variant="outline" className="mt-4 rounded-md" onClick={onRetry}>
          <RefreshCw className="size-4" aria-hidden />
          {copy.common.tryAgain}
        </Button>
      ) : null}
    </div>
  );
}
