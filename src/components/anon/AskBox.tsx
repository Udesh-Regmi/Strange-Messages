"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { Loader2, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { copy } from "@/config/copy";
import { safetyConfig } from "@/config/safety";
import { useToast } from "@/hooks/use-toast";

type AskBoxProps = {
  toUserId: string;
  enabled?: boolean;
  requireLogin?: boolean;
};

/** Anonymous question box. The sender is never shown to the receiver. */
export function AskBox({ toUserId, enabled = true, requireLogin = false }: AskBoxProps) {
  const { status } = useSession();
  const { toast } = useToast();
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const max = safetyConfig.limits.anonQuestion;

  if (!enabled) {
    return (
      <p className="rounded-lg border border-dashed border-border bg-surface-muted px-4 py-6 text-center text-small text-muted-foreground">
        {copy.askAnonymous.disabled}
      </p>
    );
  }

  if (requireLogin && status !== "authenticated") {
    return (
      <p className="rounded-lg border border-dashed border-border bg-surface-muted px-4 py-6 text-center text-small text-muted-foreground">
        {copy.askAnonymous.signInRequired}
      </p>
    );
  }

  const submit = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setSubmitting(true);
    try {
      const response = await fetch("/api/anon-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toUserId, text: trimmed }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        toast({
          title: copy.askAnonymous.failedTitle,
          description: data?.message ?? copy.askAnonymous.failedBody,
          variant: "destructive",
        });
        return;
      }
      toast({ title: copy.askAnonymous.sentTitle, description: copy.askAnonymous.sentBody });
      setText("");
    } catch {
      toast({
        title: copy.askAnonymous.failedTitle,
        description: copy.askAnonymous.failedBody,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-5 shadow-card">
      <div>
        <h2 className="font-display text-h3 text-foreground">{copy.askAnonymous.title}</h2>
        <p className="mt-1 text-small text-muted-foreground">{copy.askAnonymous.body}</p>
      </div>
      <Textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={copy.askAnonymous.placeholder}
        maxLength={max}
        rows={3}
        aria-label={copy.askAnonymous.title}
      />
      <div className="flex items-center justify-between gap-3">
        <span className="text-caption text-muted-foreground">
          {text.length}/{max}
        </span>
        <Button
          type="button"
          className="rounded-md"
          onClick={() => void submit()}
          disabled={submitting || !text.trim()}
        >
          {submitting ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Send className="size-4" aria-hidden />
          )}
          {submitting ? copy.askAnonymous.submitting : copy.askAnonymous.submit}
        </Button>
      </div>
    </div>
  );
}
