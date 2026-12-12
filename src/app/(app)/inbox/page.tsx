"use client";

import { useCallback, useEffect, useState } from "react";
import { AutoFeatureIntro } from "@/components/intro/FeatureIntro";
import { PageHelp } from "@/components/intro/PageHelp";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Ban, Inbox, Loader2 } from "lucide-react";

import { ReportDialog } from "@/components/safety/ReportDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { copy } from "@/config/copy";
import { routes } from "@/config/site";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { InboxQuestion } from "@/modules/anon-question/anon-question.service";

export default function AnonInboxPage() {
  const { status } = useSession();
  const { toast } = useToast();
  const [questions, setQuestions] = useState<InboxQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [publishDraft, setPublishDraft] = useState<Record<string, boolean>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/anon-questions?box=inbox");
      const data = await response.json().catch(() => null);
      if (response.ok && data?.success) setQuestions(data.questions ?? []);
    } catch {
      // keep empty state
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === "authenticated") void load();
    else if (status === "unauthenticated") setLoading(false);
  }, [status, load]);

  const act = async (id: string, body: Record<string, unknown>, key: string) => {
    setBusyId(`${id}:${key}`);
    try {
      const response = await fetch(`/api/anon-questions/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        toast({
          title: "Could not do that",
          description: data?.message ?? "Please try again.",
          variant: "destructive",
        });
        return false;
      }
      if (data?.masked || body.action === "answer") {
        toast({ title: "Done", description: copy.askAnonymous.maskedNote });
      }
      await load();
      return true;
    } catch {
      toast({ title: "Could not do that", variant: "destructive" });
      return false;
    } finally {
      setBusyId(null);
    }
  };

  if (status !== "authenticated") {
    return (
      <div className="container-page flex min-h-[60vh] items-center justify-center py-16">
        <div className="max-w-md rounded-lg border border-border bg-card p-8 text-center shadow-card">
          <span className="mx-auto grid size-14 place-items-center rounded-lg bg-surface-muted text-primary">
            <Inbox className="size-6" aria-hidden />
          </span>
          <h1 className="mt-5 font-display text-h2 text-foreground">{copy.askAnonymous.inboxTitle}</h1>
          <p className="mt-2 text-small leading-6 text-muted-foreground">{copy.wishForm.signInBody}</p>
          <Button asChild className="mt-6 rounded-md">
            <Link href={routes.signIn}>{copy.common.signIn}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page max-w-3xl py-10 sm:py-14">
      <div className="space-y-3">
        <Badge variant="brand" className="rounded-full px-3 py-1">
          <Inbox className="size-3" aria-hidden />
          {copy.askAnonymous.inboxTitle}
        </Badge>
        <div className="flex items-start gap-2">
          <h1 className="font-display text-h1">{copy.askAnonymous.inboxTitle}</h1>
          <AutoFeatureIntro feature="ask-anonymously" />
          <PageHelp feature="ask-anonymously" />
        </div>
      </div>

      <div className="mt-8 space-y-4">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-3 rounded-lg border border-border bg-card p-5">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-20 w-full" />
            </div>
          ))
        ) : questions.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-surface-muted px-6 py-12 text-center">
            <Inbox className="mx-auto size-7 text-muted-foreground" aria-hidden />
            <p className="mx-auto mt-3 max-w-sm text-small text-muted-foreground">
              {copy.askAnonymous.inboxEmpty}
            </p>
          </div>
        ) : (
          questions.map((q) => {
            const busy = (key: string) => busyId === `${q.id}:${key}`;
            return (
              <article
                key={q.id}
                className="rounded-lg border border-border bg-card p-5 shadow-card"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="whitespace-pre-wrap text-small leading-6 text-foreground">{q.text}</p>
                  <Badge variant="soft" className="shrink-0">
                    {q.status}
                  </Badge>
                </div>
                <p className="mt-2 text-caption text-muted-foreground">
                  {new Date(q.createdAt).toLocaleString()}
                </p>

                {q.status === "answered" && q.answer ? (
                  <div className="mt-4 rounded-lg bg-surface-muted p-4">
                    <p className="whitespace-pre-wrap text-small leading-6 text-foreground">{q.answer}</p>
                  </div>
                ) : null}

                {q.status === "pending" ? (
                  <div className="mt-4 space-y-3">
                    <Textarea
                      value={drafts[q.id] ?? ""}
                      onChange={(e) => setDrafts((d) => ({ ...d, [q.id]: e.target.value }))}
                      placeholder={copy.askAnonymous.answerPlaceholder}
                      rows={3}
                      maxLength={1000}
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        className="rounded-md"
                        disabled={busy("answer") || !(drafts[q.id] ?? "").trim()}
                        onClick={() =>
                          void act(
                            q.id,
                            {
                              action: "answer",
                              answer: drafts[q.id],
                              isPublic: Boolean(publishDraft[q.id]),
                            },
                            "answer"
                          )
                        }
                      >
                        {busy("answer") ? (
                          <Loader2 className="size-3.5 animate-spin" aria-hidden />
                        ) : null}
                        {copy.askAnonymous.answerSubmit}
                      </Button>
                      <button
                        type="button"
                        aria-pressed={Boolean(publishDraft[q.id])}
                        onClick={() =>
                          setPublishDraft((p) => ({ ...p, [q.id]: !p[q.id] }))
                        }
                        className={cn(
                          "rounded-full border border-border px-3 py-1.5 text-caption font-medium text-muted-foreground hover:border-primary/40 hover:text-foreground",
                          publishDraft[q.id] && "border-primary/50 bg-primary/10 text-primary"
                        )}
                      >
                        {publishDraft[q.id]
                          ? copy.askAnonymous.publish
                          : copy.askAnonymous.private_}
                      </button>
                    </div>
                  </div>
                ) : null}

                <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                  {q.status === "answered" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="rounded-md"
                      disabled={busy("toggle-public")}
                      onClick={() =>
                        void act(q.id, { action: q.isPublic ? "unpublish" : "publish" }, "toggle-public")
                      }
                    >
                      {q.isPublic ? copy.askAnonymous.private_ : copy.askAnonymous.publish}
                    </Button>
                  ) : null}
                  {q.status === "pending" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="rounded-md"
                      disabled={busy("ignore")}
                      onClick={() => void act(q.id, { action: "ignore" }, "ignore")}
                    >
                      {copy.askAnonymous.ignore}
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="rounded-md text-destructive hover:text-destructive"
                    disabled={busy("delete")}
                    onClick={() => void act(q.id, { action: "delete" }, "delete")}
                  >
                    {copy.askAnonymous.delete_}
                  </Button>
                  <ReportDialog targetType="question" targetId={q.id} />
                  {q.hasSender ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="gap-1.5 rounded-md text-muted-foreground"
                      disabled={busy("block-sender")}
                      onClick={() => void act(q.id, { action: "block-sender" }, "block-sender")}
                    >
                      <Ban className="size-3.5" aria-hidden />
                      {copy.askAnonymous.blockSender}
                    </Button>
                  ) : null}
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
