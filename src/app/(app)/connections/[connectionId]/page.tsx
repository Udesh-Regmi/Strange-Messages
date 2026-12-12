"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorBoundary } from "@/components/site/ErrorBoundary";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Ban,
  ChevronDown,
  Flag,
  Lightbulb,
  Loader2,
  MoreVertical,
  Send,
  VolumeX,
  X,
} from "lucide-react";

import { ReportDialog } from "@/components/safety/ReportDialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { connectionConfig } from "@/config/connections";
import { copy } from "@/config/copy";
import { routes } from "@/config/site";
import { useRealtime } from "@/hooks/useRealtime";
import { useSafetyActions } from "@/hooks/useSafetyActions";
import { useToast } from "@/hooks/use-toast";
import { messageBubble, motionTokens } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { Icebreaker } from "@/config/icebreakers";
import type {
  ChatMessageView,
  ConnectionView,
} from "@/modules/connection/connection.service";

function dayLabel(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
  if (sameDay(date, today)) return "Today";
  if (sameDay(date, yesterday)) return "Yesterday";
  return date.toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" });
}

function ChatPageInner() {
  const params = useParams<{ connectionId: string }>();
  const connectionId = params.connectionId;
  const router = useRouter();
  const { toast } = useToast();
  const { blockUser, muteTarget } = useSafetyActions();

  const [connection, setConnection] = useState<ConnectionView | null>(null);
  const [messages, setMessages] = useState<ChatMessageView[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const [ideas, setIdeas] = useState<Icebreaker[]>([]);
  const [ideasOpen, setIdeasOpen] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const typingSentAt = useRef(0);
  const typingTimer = useRef<number | undefined>(undefined);

  const channel = `conversation:${connectionId}`;
  const realtime = useRealtime(channel);

  const loadConnection = useCallback(async () => {
    try {
      const response = await fetch(`/api/connections/${connectionId}`);
      const data = await response.json().catch(() => null);
      if (response.ok && data?.success) setConnection(data.connection);
    } catch {
      // keep last state
    }
  }, [connectionId]);

  const loadMessages = useCallback(async () => {
    try {
      const response = await fetch(`/api/connections/${connectionId}/messages?limit=50`);
      const data = await response.json().catch(() => null);
      if (response.ok && data?.success) {
        setMessages(data.messages ?? []);
        await fetch(`/api/connections/${connectionId}/messages`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "read" }),
        }).catch(() => null);
      }
    } catch {
      // polling will retry
    } finally {
      setLoading(false);
    }
  }, [connectionId]);

  useEffect(() => {
    void loadConnection();
    void loadMessages();
  }, [loadConnection, loadMessages]);

  // Socket events: append new messages, track typing, refresh on deletes.
  useEffect(() => {
    if (realtime.status !== "connected") return;
    const socket = realtime.socketRef.current;
    if (!socket) return;

    const onMessage = (data: ChatMessageView & { connectionId?: string }) => {
      setMessages((current) =>
        current.some((m) => m.id === data.id) ? current : [...current, data]
      );
      setOtherTyping(false);
    };
    const onTyping = () => {
      setOtherTyping(true);
      window.clearTimeout(typingTimer.current);
      typingTimer.current = window.setTimeout(() => setOtherTyping(false), 2500);
    };
    const onDeleted = () => void loadMessages();

    socket.on("chat:message", onMessage);
    socket.on("typing", onTyping);
    socket.on("chat:deleted", onDeleted);
    return () => {
      socket.off("chat:message", onMessage);
      socket.off("typing", onTyping);
      socket.off("chat:deleted", onDeleted);
    };
  }, [realtime.status, realtime.socketRef, loadMessages]);

  // Polling fallback while the socket is down.
  useEffect(() => {
    if (realtime.status === "connected") return;
    const timer = window.setInterval(() => void loadMessages(), 4000);
    return () => window.clearInterval(timer);
  }, [realtime.status, loadMessages]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, loading]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setShowScrollDown(el.scrollHeight - el.scrollTop - el.clientHeight > 160);
  };

  const send = async (textOverride?: string) => {
    const text = (textOverride ?? draft).trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const response = await fetch(`/api/connections/${connectionId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        toast({
          title: "Could not send",
          description: data?.message ?? "Please try again.",
          variant: "destructive",
        });
        return;
      }
      setMessages((current) =>
        current.some((m) => m.id === data.message.id) ? current : [...current, data.message]
      );
      if (!textOverride) setDraft("");
    } catch {
      toast({ title: "Could not send. Please try again.", variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  const onDraftChange = (value: string) => {
    setDraft(value);
    const now = Date.now();
    if (now - typingSentAt.current > 2000 && realtime.status === "connected") {
      typingSentAt.current = now;
      realtime.emit("typing", { channel });
    }
  };

  const deleteMessage = async (message: ChatMessageView, mode: "me" | "everyone") => {
    try {
      const response = await fetch(
        `/api/connections/${connectionId}/messages/${message.id}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: mode === "everyone" ? "delete-everyone" : "delete-me" }),
        }
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        toast({ title: "Could not delete", description: data?.message, variant: "destructive" });
        return;
      }
      await loadMessages();
    } catch {
      toast({ title: "Could not delete that message.", variant: "destructive" });
    }
  };

  const revealAction = async (body: Record<string, unknown>) => {
    try {
      const response = await fetch(`/api/connections/${connectionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => null);
      if (response.ok && data?.success) setConnection(data.connection);
      else toast({ title: "Could not do that", description: data?.message, variant: "destructive" });
    } catch {
      toast({ title: "Could not do that", variant: "destructive" });
    }
  };

  const loadIdeas = async () => {
    setIdeasOpen(true);
    try {
      const response = await fetch("/api/connections/icebreakers");
      const data = await response.json().catch(() => null);
      if (response.ok && data?.success) setIdeas(data.options ?? []);
    } catch {
      // leave empty
    }
  };

  if (loading) {
    return (
      <div className="container-page py-16 text-center text-small text-muted-foreground">
        <Loader2 className="mx-auto size-5 animate-spin" aria-hidden />
      </div>
    );
  }

  if (!connection) {
    return (
      <div className="container-page py-16 text-center">
        <h1 className="font-display text-h2 text-foreground">{copy.connections.unavailable}</h1>
        <Button asChild variant="outline" className="mt-6 rounded-md">
          <a href={routes.dashboard}>Dashboard</a>
        </Button>
      </div>
    );
  }

  const isActive = connection.status === "active";
  const displayName =
    connection.mutualLevel >= 1 && connection.otherCard?.nickname
      ? connection.otherCard.nickname
      : connection.otherAlias;
  const proposalByOther = connection.proposal && !connection.proposal.byMe;

  let lastDay = "";

  return (
    <div className="container-page flex h-[calc(100dvh-4rem)] max-w-3xl flex-col py-4 sm:py-6">
      {/* Header */}
      <header className="flex items-center justify-between gap-3 border-b border-border pb-4">
        <div className="min-w-0">
          <h1 className="truncate font-display text-h3 text-foreground">{displayName}</h1>
          <p className="text-caption text-muted-foreground">
            {connection.mutualLevel === 0
              ? copy.connections.reveal.level0
              : connection.mutualLevel === 1
                ? copy.connections.reveal.level1
                : copy.connections.reveal.level2}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <RevealProgress level={connection.mutualLevel} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-md" aria-label="Connection options">
                <MoreVertical className="size-5" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="rounded-lg">
              <DropdownMenuItem
                className="gap-2"
                onClick={() => void muteTarget("connection", connection.id)}
              >
                <VolumeX className="size-4" aria-hidden />
                Mute connection
              </DropdownMenuItem>
              <DropdownMenuItem
                className="gap-2 text-destructive focus:text-destructive"
                onClick={() => {
                  void blockUser(connection.otherUserId).then((ok) => {
                    if (ok) router.push(routes.connections);
                  });
                }}
              >
                <Ban className="size-4" aria-hidden />
                Block
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="gap-2 text-destructive focus:text-destructive"
                onClick={() => {
                  void revealAction({ action: "end" }).then(() =>
                    router.push(routes.connections)
                  );
                }}
              >
                <X className="size-4" aria-hidden />
                {copy.connections.endConnection}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {isActive ? (
        <p className="border-b border-border py-2 text-center text-caption text-muted-foreground">
          {copy.connections.chat.safetyBanner}
        </p>
      ) : null}

      {/* Reveal proposal from the other side */}
      <AnimatePresence>
        {isActive && proposalByOther && connection.proposal ? (
          <motion.div
            variants={messageBubble}
            initial="hidden"
            animate="show"
            exit="exit"
            className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4"
          >
            <p className="text-small text-foreground">
              {copy.connections.reveal.promptTitle(
                displayName,
                connection.proposal.level
              )}
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                className="rounded-md"
                onClick={() => void revealAction({ action: "accept-reveal" })}
              >
                {copy.connections.reveal.accept}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="rounded-md"
                onClick={() => void revealAction({ action: "decline-reveal" })}
              >
                {copy.connections.reveal.notNow}
              </Button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Messages */}
      <div ref={scrollRef} onScroll={onScroll} className="relative flex-1 overflow-y-auto py-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-4 text-center">
            <h2 className="font-display text-h3 text-foreground">
              {copy.connections.chat.emptyTitle}
            </h2>
            <p className="mt-2 max-w-sm text-small text-muted-foreground">
              {copy.connections.chat.emptyBody}
            </p>
            {ideas.length === 0 ? (
              <Button
                type="button"
                variant="outline"
                className="mt-5 rounded-md"
                onClick={() => void loadIdeas()}
              >
                <Lightbulb className="size-4" aria-hidden />
                {copy.connections.chat.needIdea}
              </Button>
            ) : (
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {ideas.map((idea) => (
                  <button
                    key={idea.id}
                    type="button"
                    onClick={() => setDraft(idea.text)}
                    className="rounded-full border border-border bg-card px-3 py-1.5 text-caption font-medium text-muted-foreground shadow-card transition-colors hover:border-primary/40 hover:text-foreground"
                  >
                    {idea.text}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((message) => {
              const day = dayLabel(message.createdAt);
              const showDay = day !== lastDay;
              lastDay = day;
              const canDeleteEveryone =
                message.mine &&
                Date.now() - new Date(message.createdAt).getTime() <=
                  connectionConfig.deleteForEveryoneMinutes * 60000;
              return (
                <div key={message.id}>
                  {showDay ? (
                    <p className="my-4 text-center text-caption font-medium uppercase tracking-wider text-muted-foreground">
                      {day}
                    </p>
                  ) : null}
                  <motion.div
                    variants={messageBubble}
                    initial="hidden"
                    animate="show"
                    className={cn("flex", message.mine ? "justify-end" : "justify-start")}
                  >
                    <div
                      className={cn(
                        "group max-w-[80%] rounded-lg px-4 py-2.5",
                        message.mine
                          ? "rounded-br-sm bg-primary text-primary-foreground"
                          : "rounded-bl-sm border border-border bg-card text-foreground shadow-card"
                      )}
                    >
                      <p className="whitespace-pre-wrap text-small leading-6">{message.text}</p>
                      <p
                        className={cn(
                          "mt-1 text-right text-[11px]",
                          message.mine ? "text-primary-foreground/70" : "text-muted-foreground"
                        )}
                      >
                        {new Date(message.createdAt).toLocaleTimeString("en", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                        {message.mine ? (message.readAt ? " · Seen" : "") : ""}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                        <button
                          type="button"
                          className={cn(
                            "text-[11px] font-medium underline-offset-2 hover:underline",
                            message.mine ? "text-primary-foreground/80" : "text-muted-foreground"
                          )}
                          onClick={() => void deleteMessage(message, "me")}
                        >
                          {copy.connections.chat.deleteForMe}
                        </button>
                        {canDeleteEveryone ? (
                          <button
                            type="button"
                            className="text-[11px] font-medium text-primary-foreground/80 underline-offset-2 hover:underline"
                            onClick={() => void deleteMessage(message, "everyone")}
                          >
                            {copy.connections.chat.deleteForEveryone}
                          </button>
                        ) : null}
                        {!message.mine ? (
                          <ReportDialog
                            targetType="message"
                            targetId={message.id}
                            trigger={
                              <button
                                type="button"
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground underline-offset-2 hover:underline"
                              >
                                <Flag className="size-3" aria-hidden />
                                {copy.connections.chat.reportMessage}
                              </button>
                            }
                          />
                        ) : null}
                      </div>
                    </div>
                  </motion.div>
                </div>
              );
            })}
            {otherTyping ? (
              <p className="text-caption text-muted-foreground">{copy.connections.chat.typing}</p>
            ) : null}
          </div>
        )}

        {showScrollDown ? (
          <button
            type="button"
            onClick={() => {
              const el = scrollRef.current;
              if (el) el.scrollTop = el.scrollHeight;
            }}
            aria-label={copy.connections.chat.scrollToBottom}
            className="sticky bottom-2 left-1/2 grid size-9 -translate-x-1/2 place-items-center rounded-full border border-border bg-card text-muted-foreground shadow-card"
          >
            <ChevronDown className="size-5" aria-hidden />
          </button>
        ) : null}
      </div>

      {/* Composer */}
      {isActive ? (
        <div className="border-t border-border pt-3">
          <div className="flex items-end gap-2">
            <Popover open={ideasOpen} onOpenChange={setIdeasOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="rounded-md text-muted-foreground"
                  aria-label={copy.connections.chat.needIdea}
                  onClick={() => void loadIdeas()}
                >
                  <Lightbulb className="size-5" aria-hidden />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-72 rounded-lg" align="start">
                <div className="space-y-2">
                  {ideas.map((idea) => (
                    <button
                      key={idea.id}
                      type="button"
                      className="block w-full rounded-md border border-border px-3 py-2 text-left text-small text-foreground transition-colors hover:border-primary/40"
                      onClick={() => {
                        setDraft(idea.text);
                        setIdeasOpen(false);
                      }}
                    >
                      {idea.text}
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>

            <Textarea
              value={draft}
              onChange={(e) => onDraftChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
              placeholder={copy.connections.chat.placeholder}
              rows={2}
              maxLength={connectionConfig.maxMessageLength}
              aria-label={copy.connections.chat.placeholder}
              className="flex-1 resize-none"
            />
            <Button
              type="button"
              className="rounded-md"
              disabled={sending || !draft.trim()}
              onClick={() => void send()}
              aria-label={copy.connections.chat.send}
            >
              {sending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <Send className="size-4" aria-hidden />
              )}
            </Button>
          </div>
          {connection.mutualLevel < 2 ? (
            <p className="mt-2 text-caption text-muted-foreground">
              {copy.connections.chat.sensitiveMasked}
            </p>
          ) : null}
          {isActive && connection.mutualLevel < 2 && !connection.proposal ? (
            <div className="mt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-md"
                onClick={() =>
                  void revealAction({
                    action: "propose-reveal",
                    level: connection.mutualLevel + 1,
                  })
                }
              >
                {connection.mutualLevel === 0
                  ? copy.connections.reveal.propose(1)
                  : copy.connections.reveal.propose(2)}
              </Button>
              {connection.myLevel > connection.mutualLevel ? (
                <span className="ml-2 text-caption text-muted-foreground">
                  Waiting for them…
                </span>
              ) : null}
            </div>
          ) : null}
          {isActive && connection.mutualLevel > 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mt-1 rounded-md text-muted-foreground"
              onClick={() =>
                void revealAction({
                  action: "step-back",
                  level: Math.max(0, connection.myLevel - 1),
                })
              }
            >
              {copy.connections.reveal.stepBack}
            </Button>
          ) : null}
        </div>
      ) : (
        <p className="border-t border-border pt-4 text-center text-small text-muted-foreground">
          {connection.status === "blocked"
            ? "This connection is closed."
            : "This chat is not open."}
        </p>
      )}
    </div>
  );
}

function RevealProgress({ level }: { level: number }) {
  return (
    <div
      className="flex items-center gap-1.5"
      role="img"
      aria-label={`${copy.connections.reveal.progressLabel}: ${level}/2`}
      title={copy.connections.reveal.progressLabel}
    >
      {[0, 1, 2].map((step) => (
        <motion.span
          key={step}
          animate={{ scale: step <= level ? 1 : 0.85, opacity: step <= level ? 1 : 0.35 }}
          transition={motionTokens.spring.soft}
          className={cn(
            "size-2.5 rounded-full border border-border",
            step <= level ? "border-primary bg-primary" : "bg-surface-muted"
          )}
        />
      ))}
    </div>
  );
}

export default function ChatPage() {
  return (
    <ErrorBoundary
      label="chat"
      fallback={(
        <div className="container-page py-16 text-center">
          <p className="text-small text-muted-foreground">
            This area could not load. Your messages are safe — please refresh the page.
          </p>
        </div>
      )}
    >
      <ChatPageInner />
    </ErrorBoundary>
  );
}
