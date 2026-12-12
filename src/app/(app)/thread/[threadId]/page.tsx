"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Ban,
  Lock,
  Loader2,
  LockOpen,
  Send,
  Trash2,
  VolumeX,
} from "lucide-react";

import { ReactionBar } from "@/components/threads/ReactionBar";
import { ReportDialog } from "@/components/safety/ReportDialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { threadConfig, threadTopics } from "@/config/threads";
import { copy } from "@/config/copy";
import { routes } from "@/config/site";
import { useSafetyActions } from "@/hooks/useSafetyActions";
import { useToast } from "@/hooks/use-toast";
import { listItem, staggerContainer } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type {
  ReactionSummary,
  ReplyView,
  ThreadView,
} from "@/modules/threads/threads.service";

const topicLabel = new Map<string, string>(threadTopics.map((t) => [t.id, t.label]));

export default function ThreadDetailPage() {
  const params = useParams<{ threadId: string }>();
  const threadId = params.threadId;
  const router = useRouter();
  const { data: session, status } = useSession();
  const { toast } = useToast();
  const { blockUser, muteTarget } = useSafetyActions();

  const [thread, setThread] = useState<ThreadView | null>(null);
  const [replies, setReplies] = useState<ReplyView[]>([]);
  const [reactions, setReactions] = useState<ReactionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [body, setBody] = useState("");
  const [anonymous, setAnonymous] = useState(true);
  const [parentReplyId, setParentReplyId] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const myId = (session?.user as { _id?: string } | undefined)?._id;

  const load = useCallback(async () => {
    try {
      const response = await fetch(`/api/threads/${threadId}`);
      const data = await response.json().catch(() => null);
      if (response.status === 404) {
        setNotFound(true);
        return;
      }
      if (!response.ok || !data?.success) throw new Error("failed");
      setThread(data.thread);
      setReplies(data.replies ?? []);
      setReactions(data.reactions ?? []);
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [threadId]);

  useEffect(() => {
    void load();
  }, [load]);

  const postReply = async () => {
    if (!body.trim()) return;
    setPosting(true);
    try {
      const response = await fetch(`/api/threads/${threadId}/replies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: body.trim(),
          parentReplyId: parentReplyId ?? undefined,
          postAsAnonymous: anonymous,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        toast({
          title: "Could not reply",
          description: data?.message ?? "Please try again.",
          variant: "destructive",
        });
        return;
      }
      setBody("");
      setParentReplyId(null);
      await load();
    } catch {
      toast({ title: "Could not reply. Please try again.", variant: "destructive" });
    } finally {
      setPosting(false);
    }
  };

  const toggleLock = async () => {
    if (!thread) return;
    setBusy("lock");
    try {
      const response = await fetch(`/api/threads/${threadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locked: !thread.locked }),
      });
      if (response.ok) await load();
    } catch {
      // ignore
    } finally {
      setBusy(null);
    }
  };

  const removeThread = async () => {
    setBusy("delete");
    try {
      const response = await fetch(`/api/threads/${threadId}`, { method: "DELETE" });
      if (response.ok) router.push(routes.threadList);
    } catch {
      setBusy(null);
    }
  };

  const removeReply = async (replyId: string) => {
    setBusy(`reply-${replyId}`);
    try {
      const response = await fetch(`/api/threads/replies/${replyId}`, { method: "DELETE" });
      if (response.ok) await load();
    } catch {
      // ignore
    } finally {
      setBusy(null);
    }
  };

  if (loading) {
    return (
      <div className="container-page max-w-3xl space-y-4 py-10">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-40 rounded-lg" />
        <Skeleton className="h-24 rounded-lg" />
      </div>
    );
  }

  if (notFound || !thread) {
    return (
      <div className="container-page max-w-3xl py-16 text-center">
        <h1 className="font-display text-h2 text-foreground">{copy.notAvailable.title}</h1>
        <p className="mt-2 text-small text-muted-foreground">{copy.notAvailable.body}</p>
        <Button asChild variant="outline" className="mt-6 rounded-md">
          <a href={routes.threadList}>{copy.threads.title}</a>
        </Button>
      </div>
    );
  }

  const isMine = Boolean(myId) && thread.authorId === myId;
  const topLevel = replies.filter((r) => !r.parentReplyId);
  const childrenOf = (id: string) => replies.filter((r) => r.parentReplyId === id);
  const reactionsFor = (targetType: "thread" | "reply", targetId: string) =>
    reactions.filter((r) => r.targetType === targetType && r.targetId === targetId);

  return (
    <div className="container-page max-w-3xl py-10 sm:py-14">
      <Button asChild variant="ghost" size="sm" className="mb-6 rounded-md text-muted-foreground">
        <a href={routes.threadList}>
          <ArrowLeft className="size-4" aria-hidden />
          {copy.threads.title}
        </a>
      </Button>

      <article className="rounded-lg border border-border bg-card p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-caption text-muted-foreground">
          <span className="rounded-full bg-surface-muted px-2.5 py-1 font-medium text-foreground">
            {topicLabel.get(thread.topic) ?? thread.topic}
          </span>
          <span>{thread.authorAlias}</span>
          <span aria-hidden>·</span>
          <span>{new Date(thread.createdAt).toLocaleString()}</span>
          {thread.locked ? (
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <Lock className="size-3.5" aria-hidden />
              {copy.threads.lockedNote}
            </span>
          ) : null}
        </div>

        <h1 className="mt-4 text-balance font-display text-h1 text-foreground">{thread.title}</h1>
        <p className="mt-4 whitespace-pre-wrap text-body leading-7 text-foreground/90">
          {thread.body}
        </p>

        <div className="mt-6 border-t border-border pt-5">
          <ReactionBar targetType="thread" targetId={thread.id} summaries={reactionsFor("thread", thread.id)} />
          <div className="mt-4 flex flex-wrap gap-2">
            <ReportDialog targetType="thread" targetId={thread.id} />
            {status === "authenticated" && !isMine ? (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 rounded-md text-muted-foreground"
                  onClick={() => void muteTarget("thread", thread.id)}
                >
                  <VolumeX className="size-3.5" aria-hidden />
                  {copy.threads.muteThread}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 rounded-md text-muted-foreground"
                  onClick={() => void blockUser(thread.authorId)}
                >
                  <Ban className="size-3.5" aria-hidden />
                  Block
                </Button>
              </>
            ) : null}
            {isMine ? (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 rounded-md text-muted-foreground"
                  onClick={() => void toggleLock()}
                  disabled={busy === "lock"}
                >
                  {thread.locked ? (
                    <LockOpen className="size-3.5" aria-hidden />
                  ) : (
                    <Lock className="size-3.5" aria-hidden />
                  )}
                  {thread.locked ? copy.threads.unlockThread : copy.threads.lockThread}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 rounded-md text-destructive hover:text-destructive"
                  onClick={() => void removeThread()}
                  disabled={busy === "delete"}
                >
                  <Trash2 className="size-3.5" aria-hidden />
                  {copy.threads.deletePost}
                </Button>
              </>
            ) : null}
          </div>
        </div>
      </article>

      {status === "authenticated" ? (
        thread.locked && !isMine ? (
          <p className="mt-6 rounded-lg border border-dashed border-border bg-surface-muted px-4 py-5 text-center text-small text-muted-foreground">
            {copy.threads.lockedNote}
          </p>
        ) : (
          <div className="mt-6 rounded-lg border border-border bg-card p-5 shadow-card">
            {parentReplyId ? (
              <p className="mb-3 text-caption text-muted-foreground">
                Replying —{" "}
                <button
                  type="button"
                  className="font-medium text-primary hover:underline"
                  onClick={() => setParentReplyId(null)}
                >
                  reply to the thread instead
                </button>
              </p>
            ) : null}
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={copy.threads.replyPlaceholder}
              rows={3}
              maxLength={threadConfig.limits.reply}
              aria-label={copy.threads.replyPlaceholder}
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-small text-muted-foreground">
                <input
                  type="checkbox"
                  checked={anonymous}
                  onChange={(e) => setAnonymous(e.target.checked)}
                  className="size-4 rounded border-input accent-primary"
                />
                {copy.threads.postAsAnonymous}
              </label>
              <Button
                type="button"
                className="rounded-md"
                disabled={posting || !body.trim() || (thread.locked && !isMine)}
                onClick={() => void postReply()}
              >
                {posting ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Send className="size-4" aria-hidden />
                )}
                {posting ? copy.threads.replying : copy.threads.replySubmit}
              </Button>
            </div>
          </div>
        )
      ) : (
        <p className="mt-6 rounded-lg border border-dashed border-border bg-surface-muted px-4 py-5 text-center text-small text-muted-foreground">
          Please sign in to reply.
        </p>
      )}

      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="show"
        className="mt-8 space-y-3"
      >
        {topLevel.map((reply) => (
          <motion.div key={reply.id} variants={listItem}>
            <ReplyCard
              reply={reply}
              reactions={reactionsFor("reply", reply.id)}
              myId={myId}
              onReply={() => setParentReplyId(reply.id)}
              onDelete={() => void removeReply(reply.id)}
              busy={busy === `reply-${reply.id}`}
            />
            <div className="ml-6 mt-3 space-y-3 sm:ml-10">
              {childrenOf(reply.id).map((child) => (
                <ReplyCard
                  key={child.id}
                  reply={child}
                  reactions={reactionsFor("reply", child.id)}
                  myId={myId}
                  onReply={() => setParentReplyId(reply.id)}
                  onDelete={() => void removeReply(child.id)}
                  busy={busy === `reply-${child.id}`}
                  nested
                />
              ))}
            </div>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}

function ReplyCard({
  reply,
  reactions,
  myId,
  onReply,
  onDelete,
  busy,
  nested = false,
}: {
  reply: ReplyView;
  reactions: ReactionSummary[];
  myId?: string;
  onReply: () => void;
  onDelete: () => void;
  busy: boolean;
  nested?: boolean;
}) {
  const isMine = Boolean(myId) && reply.authorId === myId;
  return (
    <article
      className={cn(
        "rounded-lg border border-border bg-card p-4 shadow-card",
        nested && "bg-surface-muted/60"
      )}
    >
      <div className="flex flex-wrap items-center gap-2 text-caption text-muted-foreground">
        <span className="font-medium text-foreground">{reply.authorAlias}</span>
        <span aria-hidden>·</span>
        <span>{new Date(reply.createdAt).toLocaleString()}</span>
      </div>
      <p className="mt-2 whitespace-pre-wrap text-small leading-6 text-foreground/90">
        {reply.body}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <ReactionBar targetType="reply" targetId={reply.id} summaries={reactions} />
        <span className="flex gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-md text-muted-foreground"
            onClick={onReply}
          >
            Reply
          </Button>
          <ReportDialog targetType="reply" targetId={reply.id} />
          {isMine ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="gap-1.5 rounded-md text-destructive hover:text-destructive"
              onClick={onDelete}
              disabled={busy}
            >
              <Trash2 className="size-3.5" aria-hidden />
              {copy.threads.deletePost}
            </Button>
          ) : null}
        </span>
      </div>
    </article>
  );
}
