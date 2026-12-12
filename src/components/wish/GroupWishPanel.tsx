"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check, Users, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { wishFeatures } from "@/config/celebrations";
import { copy } from "@/config/copy";
import { useToast } from "@/hooks/use-toast";
import { fadeUp } from "@/lib/motion";
import { cn } from "@/lib/utils";

type GroupMessage = {
  id: string;
  authorLabel: string;
  text: string;
  status: string;
  createdAt: string;
};

/**
 * Group wish (Phase F1): visitors add a message by link; the owner approves.
 * Approved messages then play in turn under the celebration.
 */
export function GroupWishPanel({ wishId, isOwner = false }: { wishId: string; isOwner?: boolean }) {
  const { toast } = useToast();
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const [text, setText] = useState("");
  const [anonymous, setAnonymous] = useState(true);
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/wishes/${encodeURIComponent(wishId)}/group`);
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) setMessages(data.messages ?? []);
    } catch {
      // section stays hidden on failure
    }
  }, [wishId]);

  useEffect(() => {
    void load();
  }, [load]);

  const submit = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch(`/api/wishes/${encodeURIComponent(wishId)}/group`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.trim(), anonymous }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) throw new Error(data?.message ?? "Could not send.");
      setText("");
      toast({ title: copy.linkWish.groupAdded });
      void load();
    } catch (error) {
      toast({
        title: "Could not add your message",
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  const moderate = async (id: string, action: "approved" | "rejected") => {
    try {
      const res = await fetch(`/api/wishes/${encodeURIComponent(wishId)}/group/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) throw new Error(data?.message ?? "Could not update.");
      void load();
    } catch (error) {
      toast({
        title: "Could not update",
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
    }
  };

  if (!wishFeatures.groupWish) return null;

  const approved = messages.filter((m) => m.status === "approved");
  const pending = messages.filter((m) => m.status === "pending");

  return (
    <section className="mt-6 rounded-lg border border-border bg-card p-6 shadow-card" aria-label={copy.linkWish.groupTitle}>
      <div className="flex items-center gap-2">
        <Users className="size-4 text-primary" aria-hidden />
        <h2 className="font-display text-h3 text-foreground">{copy.linkWish.groupTitle}</h2>
      </div>
      <p className="mt-1 text-small text-muted-foreground">{copy.linkWish.groupBody}</p>

      {approved.length > 0 && (
        <div className="mt-5 space-y-3">
          {approved.map((message, index) => (
            <motion.blockquote
              key={message.id}
              variants={fadeUp}
              initial="hidden"
              animate="show"
              transition={{ delay: index * 0.15 }}
              className="rounded-lg border border-border bg-surface-muted p-4"
            >
              <p className="whitespace-pre-wrap text-small leading-6 text-foreground/90">{message.text}</p>
              <footer className="mt-2 text-caption text-muted-foreground">
                — {message.authorLabel}
              </footer>
            </motion.blockquote>
          ))}
        </div>
      )}

      {isOwner && pending.length > 0 && (
        <div className="mt-5 space-y-3">
          <h3 className="text-small font-semibold text-foreground">Waiting for your approval</h3>
          {pending.map((message) => (
            <div key={message.id} className="rounded-lg border border-dashed border-border p-4">
              <p className="whitespace-pre-wrap text-small leading-6 text-foreground/90">{message.text}</p>
              <p className="mt-1 text-caption text-muted-foreground">— {message.authorLabel}</p>
              <div className="mt-3 flex gap-2">
                <Button type="button" size="sm" className="rounded-md" onClick={() => void moderate(message.id, "approved")}>
                  <Check className="size-3.5" aria-hidden /> Approve
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="rounded-md"
                  onClick={() => void moderate(message.id, "rejected")}
                >
                  <X className="size-3.5" aria-hidden /> Remove
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!isOwner && (
        <div className={cn("mt-5 space-y-3 border-t border-border pt-5")}>
          <Label htmlFor="group-wish-text">{copy.linkWish.groupAdd}</Label>
          <Textarea
            id="group-wish-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={copy.linkWish.groupPlaceholder}
            maxLength={500}
            rows={3}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-small text-muted-foreground">
              <Switch checked={anonymous} onCheckedChange={setAnonymous} aria-label={copy.linkWish.groupAnonymous} />
              {copy.linkWish.groupAnonymous}
            </label>
            <Button type="button" className="rounded-md" onClick={() => void submit()} disabled={sending || !text.trim()}>
              {copy.linkWish.groupAdd}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
