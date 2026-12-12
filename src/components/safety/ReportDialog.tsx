"use client";

import { useState, type ReactNode } from "react";
import { Flag, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { copy } from "@/config/copy";
import { reportReasons, type ReportReasonId, type ReportTargetType } from "@/config/safety";
import { useToast } from "@/hooks/use-toast";

type ReportDialogProps = {
  targetType: ReportTargetType;
  targetId: string;
  trigger?: ReactNode;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

/** One shared report form used by every social surface. */
export function ReportDialog({
  targetType,
  targetId,
  trigger,
  defaultOpen = false,
  onOpenChange,
}: ReportDialogProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(defaultOpen);
  const [reason, setReason] = useState<ReportReasonId>("spam");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    onOpenChange?.(next);
  };

  const submit = async () => {
    setSubmitting(true);
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType, targetId, reason, note: note.trim() || undefined }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        toast({
          title: copy.report.errorTitle,
          description: data?.message ?? copy.report.errorBody,
          variant: "destructive",
        });
        return;
      }
      toast({ title: copy.report.successTitle, description: copy.report.successBody });
      setNote("");
      handleOpenChange(false);
    } catch {
      toast({
        title: copy.report.errorTitle,
        description: copy.report.errorBody,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button type="button" variant="ghost" size="sm" className="gap-1.5 rounded-md text-muted-foreground">
            <Flag className="size-3.5" aria-hidden />
            {copy.report.trigger}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="rounded-lg sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{copy.report.title}</DialogTitle>
          <DialogDescription>{copy.report.body}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{copy.report.reasonLabel}</Label>
            <RadioGroup value={reason} onValueChange={(v) => setReason(v as ReportReasonId)}>
              {reportReasons.map((item) => (
                <div key={item.id} className="flex items-center gap-2.5">
                  <RadioGroupItem value={item.id} id={`report-${item.id}`} />
                  <Label htmlFor={`report-${item.id}`} className="font-normal">
                    {item.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <Label htmlFor="report-note">{copy.report.noteLabel}</Label>
            <Textarea
              id="report-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={copy.report.notePlaceholder}
              maxLength={500}
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" className="rounded-md" onClick={() => handleOpenChange(false)}>
            {copy.common.cancel}
          </Button>
          <Button type="button" className="rounded-md" onClick={submit} disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                {copy.report.submitting}
              </>
            ) : (
              copy.report.submit
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
