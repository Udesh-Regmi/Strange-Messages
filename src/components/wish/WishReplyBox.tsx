"use client";

import { useState } from "react";
import { Loader2, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { copy } from "@/config/copy";
import { useToast } from "@/hooks/use-toast";

/** Private thank-you back to the wish sender (sender stays anonymous). */
export function WishReplyBox({ wishId }: { wishId: string }) {
  const { toast } = useToast();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async () => {
    if (!text.trim()) return;
    setSending(true);
    try {
      const response = await fetch(`/api/wishes/${wishId}/replies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.trim() }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        toast({ title: copy.wishReply.failed, description: data?.message, variant: "destructive" });
        return;
      }
      toast({ title: copy.wishReply.sentTitle, description: copy.wishReply.sentBody });
      setText("");
      setSent(true);
    } catch {
      toast({ title: copy.wishReply.failed, variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="rounded-lg border border-border bg-card p-5 text-center shadow-card">
        <p className="text-small text-muted-foreground">{copy.wishReply.sentBody}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-5 shadow-card">
      <div>
        <h2 className="font-display text-h3 text-foreground">{copy.wishReply.title}</h2>
        <p className="mt-1 text-small text-muted-foreground">{copy.wishReply.body}</p>
      </div>
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={copy.wishReply.placeholder}
        maxLength={500}
        rows={3}
        aria-label={copy.wishReply.title}
      />
      <div className="flex justify-end">
        <Button
          type="button"
          className="rounded-md"
          disabled={sending || !text.trim()}
          onClick={() => void submit()}
        >
          {sending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Send className="size-4" aria-hidden />
          )}
          {sending ? copy.wishReply.sending : copy.wishReply.submit}
        </Button>
      </div>
    </div>
  );
}
