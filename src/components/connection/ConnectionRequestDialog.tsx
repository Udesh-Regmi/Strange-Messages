"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Loader2, RefreshCw, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { connectionConfig } from "@/config/connections";
import { copy } from "@/config/copy";
import type { Icebreaker } from "@/config/icebreakers";
import { useToast } from "@/hooks/use-toast";

type ConnectionRequestDialogProps = {
  targetId: string;
  trigger?: ReactNode;
  onSent?: () => void;
};

/** Mutual-consent opener: pick 1 of 3 icebreakers (+ optional note), then send. */
export function ConnectionRequestDialog({
  targetId,
  trigger,
  onSent,
}: ConnectionRequestDialogProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<Icebreaker[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  const loadOptions = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/connections/icebreakers");
      const data = await response.json().catch(() => null);
      if (response.ok && data?.success) {
        setOptions(data.options ?? []);
        setSelected((current) =>
          current && (data.options ?? []).some((o: Icebreaker) => o.id === current)
            ? current
            : ((data.options ?? [])[0]?.id ?? "")
        );
      }
    } catch {
      // options stay empty; send button stays disabled
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) void loadOptions();
  }, [open, loadOptions]);

  const send = async () => {
    if (!selected) return;
    setSending(true);
    try {
      const response = await fetch("/api/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetId,
          icebreakerId: selected,
          note: note.trim() || undefined,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        toast({
          title: copy.connections.requestFailed,
          description: data?.message,
          variant: "destructive",
        });
        return;
      }
      toast({ title: copy.connections.requestSent });
      setOpen(false);
      setNote("");
      onSent?.();
    } catch {
      toast({ title: copy.connections.requestFailed, variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button className="rounded-md">
            <Send className="size-4" aria-hidden />
            {copy.connections.sayHello}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="rounded-lg sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{copy.connections.requestTitle}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>{copy.connections.icebreakerLabel}</Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gap-1.5 rounded-md text-muted-foreground"
                onClick={() => void loadOptions()}
                disabled={loading}
              >
                <RefreshCw className={loading ? "size-3.5 animate-spin" : "size-3.5"} aria-hidden />
                {copy.connections.anotherThree}
              </Button>
            </div>
            {loading && options.length === 0 ? (
              <p className="flex items-center gap-2 text-small text-muted-foreground">
                <Loader2 className="size-4 animate-spin" aria-hidden />
                …
              </p>
            ) : (
              <RadioGroup value={selected} onValueChange={setSelected} className="grid gap-2">
                {options.map((option) => (
                  <div
                    key={option.id}
                    className="flex items-start gap-2.5 rounded-lg border border-border px-3 py-2.5"
                  >
                    <RadioGroupItem value={option.id} id={`ice-${option.id}`} className="mt-0.5" />
                    <Label htmlFor={`ice-${option.id}`} className="font-normal leading-6">
                      {option.text}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="request-note">{copy.connections.noteLabel}</Label>
            <Textarea
              id="request-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={copy.connections.notePlaceholder}
              maxLength={connectionConfig.maxNoteLength}
              rows={2}
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" className="rounded-md" onClick={() => setOpen(false)}>
            {copy.common.cancel}
          </Button>
          <Button
            type="button"
            className="rounded-md"
            disabled={sending || !selected}
            onClick={() => void send()}
          >
            {sending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
            {sending ? copy.connections.sending : copy.connections.sendRequest}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
