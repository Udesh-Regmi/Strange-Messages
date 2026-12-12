"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, PenLine } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { threadConfig, threadTopics } from "@/config/threads";
import { copy } from "@/config/copy";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export function CreateThreadDialog() {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [topic, setTopic] = useState<string>("general");
  const [anonymous, setAnonymous] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const limits = threadConfig.limits;

  const submit = async () => {
    setSubmitting(true);
    try {
      const response = await fetch("/api/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          body: body.trim(),
          topic,
          postAsAnonymous: anonymous,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        toast({
          title: copy.threads.createFailed,
          description: data?.message,
          variant: "destructive",
        });
        return;
      }
      toast({ title: copy.threads.created });
      setOpen(false);
      setTitle("");
      setBody("");
      router.push(`/threads/${data.threadId}`);
    } catch {
      toast({ title: copy.threads.createFailed, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="rounded-md">
          <PenLine className="size-4" aria-hidden />
          {copy.threads.newThread}
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-lg sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{copy.threads.createTitle}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="thread-title">{copy.threads.fieldTitle}</Label>
            <Input
              id="thread-title"
              value={title}
              maxLength={limits.title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={copy.threads.fieldTitlePlaceholder}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="thread-topic">{copy.threads.fieldTopic}</Label>
            <select
              id="thread-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {threadTopics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="thread-body">{copy.threads.fieldBody}</Label>
            <Textarea
              id="thread-body"
              value={body}
              maxLength={limits.body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={copy.threads.fieldBodyPlaceholder}
              rows={5}
            />
            <p className="text-right text-caption text-muted-foreground">
              {body.length}/{limits.body}
            </p>
          </div>

          <div className="space-y-2">
            <Label>{copy.threads.postAs}</Label>
            <RadioGroup
              value={anonymous ? "anonymous" : "nickname"}
              onValueChange={(v) => setAnonymous(v === "anonymous")}
              className="grid gap-2"
            >
              {[
                { id: "nickname", label: copy.threads.postAsNickname },
                { id: "anonymous", label: copy.threads.postAsAnonymous },
              ].map((option) => (
                <div
                  key={option.id}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg border border-border px-3 py-2.5",
                    (anonymous ? "anonymous" : "nickname") === option.id &&
                      "border-primary/50 bg-primary/5"
                  )}
                >
                  <RadioGroupItem value={option.id} id={`post-as-${option.id}`} />
                  <Label htmlFor={`post-as-${option.id}`} className="font-normal">
                    {option.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
            {anonymous ? (
              <p className="text-caption text-muted-foreground">{copy.threads.aliasNote}</p>
            ) : null}
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" className="rounded-md" onClick={() => setOpen(false)}>
            {copy.common.cancel}
          </Button>
          <Button
            type="button"
            className="rounded-md"
            disabled={submitting || title.trim().length < 3 || !body.trim()}
            onClick={() => void submit()}
          >
            {submitting ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : null}
            {submitting ? copy.threads.creating : copy.threads.createSubmit}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
