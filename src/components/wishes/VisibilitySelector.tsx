"use client";

import { useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { copy } from "@/config/copy";
import type { WishVisibility } from "@/types/wish";
import { cn } from "@/lib/utils";

type VisibilitySelectorProps = {
  value: WishVisibility;
  onChange: (next: WishVisibility) => void;
  /** Hide the section label when embedded in a dashboard list row. */
  compact?: boolean;
  disabled?: boolean;
  idPrefix?: string;
};

/**
 * One visibility selector used by the create form and the dashboard.
 * Switching to "community" always asks first.
 */
export function VisibilitySelector({
  value,
  onChange,
  compact = false,
  disabled = false,
  idPrefix = "visibility",
}: VisibilitySelectorProps) {
  const [pending, setPending] = useState<WishVisibility | null>(null);

  const requestChange = (next: WishVisibility) => {
    if (next === value) return;
    if (next === "community") {
      setPending(next);
      return;
    }
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {!compact && (
        <p className="text-sm font-medium text-foreground">{copy.wishVisibility.label}</p>
      )}

      <RadioGroup
        value={value}
        onValueChange={(v) => requestChange(v as WishVisibility)}
        disabled={disabled}
        className="grid gap-2"
        aria-label={copy.wishVisibility.label}
      >
        {copy.wishVisibility.options.map((option) => (
          <div
            key={option.id}
            className={cn(
              "flex items-start gap-3 rounded-lg border border-border bg-background p-3 transition-colors",
              value === option.id && "border-primary/50 bg-primary/5"
            )}
          >
            <RadioGroupItem
              value={option.id}
              id={`${idPrefix}-${option.id}`}
              className="mt-0.5"
            />
            <div className="min-w-0">
              <Label htmlFor={`${idPrefix}-${option.id}`} className="font-medium">
                {option.label}
              </Label>
              <p className="mt-0.5 text-caption leading-5 text-muted-foreground">
                {option.description}
              </p>
            </div>
          </div>
        ))}
      </RadioGroup>

      <AlertDialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent className="rounded-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>{copy.wishVisibility.confirmTitle}</AlertDialogTitle>
            <AlertDialogDescription>{copy.wishVisibility.confirmBody}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{copy.wishVisibility.cancelAction}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (pending) onChange(pending);
                setPending(null);
              }}
            >
              {copy.wishVisibility.confirmAction}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
