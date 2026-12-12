"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { copy } from "@/config/copy";
import { useToast } from "@/hooks/use-toast";

const DISMISSED_KEY = "age-gate-dismissed";

/**
 * One-time 18+ confirmation for social features (connections, nearby, chat).
 * Wish creation is never blocked by this dialog.
 */
export function AgeGateDialog() {
  const { data: session, status, update } = useSession();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const ageConfirmedAt = (session?.user as { ageConfirmedAt?: string | null } | undefined)
    ?.ageConfirmedAt;

  useEffect(() => {
    if (status !== "authenticated" || ageConfirmedAt) {
      setOpen(false);
      return;
    }
    try {
      if (window.sessionStorage.getItem(DISMISSED_KEY)) return;
    } catch {
      // storage unavailable: still show the dialog
    }
    setOpen(true);
  }, [status, ageConfirmedAt]);

  const confirm = async () => {
    setSubmitting(true);
    try {
      const response = await fetch("/api/safety/age-confirm", { method: "POST" });
      if (!response.ok) throw new Error("failed");
      await update({});
      setOpen(false);
    } catch {
      toast({ title: "Could not save. Please try again.", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const later = () => {
    try {
      window.sessionStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // ignore
    }
    setOpen(false);
  };

  if (status !== "authenticated") return null;

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : later())}>
      <DialogContent className="rounded-lg sm:max-w-md" onEscapeKeyDown={later} onInteractOutside={later}>
        <DialogHeader>
          <DialogTitle>{copy.ageGate.title}</DialogTitle>
          <DialogDescription>{copy.ageGate.body}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button type="button" variant="outline" className="rounded-md" onClick={later}>
            {copy.ageGate.later}
          </Button>
          <Button type="button" className="rounded-md" onClick={confirm} disabled={submitting}>
            {copy.ageGate.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
