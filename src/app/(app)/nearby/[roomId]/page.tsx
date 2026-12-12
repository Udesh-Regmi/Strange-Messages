"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorBoundary } from "@/components/site/ErrorBoundary";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2, Send, ShieldAlert, VolumeX } from "lucide-react";

import { ReactionBar } from "@/components/threads/ReactionBar";
import { ConnectionRequestDialog } from "@/components/connection/ConnectionRequestDialog";
import { ReportDialog } from "@/components/safety/ReportDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { randomAlias } from "@/config/threads";
import { copy } from "@/config/copy";
import { nearbyConfig } from "@/config/nearby";
import { routes } from "@/config/site";
import { useRealtime } from "@/hooks/useRealtime";
import { useSafetyActions } from "@/hooks/useSafetyActions";
import { useToast } from "@/hooks/use-toast";
import { messageBubble } from "@/lib/motion";
import type { ReactionSummary } from "@/modules/threads/threads.service";
import type { RoomMessageView } from "@/modules/nearby/nearby.service";
import Link from "next/link";

type AliasSession = { alias: string; colorSeed: number };

function loadAlias(roomId: string): AliasSession {
  const key = `nearby-alias:${roomId}`;
  try {
    const raw = window.sessionStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as AliasSession;
      if (parsed.alias && typeof parsed.colorSeed === "number") return parsed;
    }
  } catch {
    // regenerate below
  }
  const fresh: AliasSession = {
    alias: randomAlias(),
    colorSeed: Math.floor(Math.random() * 360),
  };
  try {
    window.sessionStorage.setItem(key, JSON.stringify(fresh));
  } catch {
    // session alias still works in memory for this visit
  }
  return fresh;
}

function NearbyRoomPageInner() {
  const params = useParams<{ roomId: string }>();
  const roomId = params.roomId;
  const { data: session, status } = useSession();
  const { toast } = useToast();
  const { muteTarget } = useSafetyActions();

  const [messages, setMessages] = useState<RoomMessageView[]>([]);
  const [reactions, setReactions] = useState<ReactionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [onlineCount, setOnlineCount] = useState(0);
  const [aliasSession, setAliasSession] = useState<AliasSession | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const ageConfirmed = Boolean(
    (session?.user as { ageConfirmedAt?: string | null } | undefined)?.ageConfirmedAt
  );

  const realtime = useRealtime(`room:${roomId}`);

  const loadMessages = useCallback(async () => {
    try {
      const response = await fetch(`/api/nearby/rooms/${roomId}/messages`);
      const data = await response.json().catch(() => null);
      if (response.status === 404) {
        setError(copy.connections.unavailable);
        return;
      }
      if (response.ok && data?.success) {
        setMessages(data.messages ?? []);
        setReactions(data.reactions ?? []);
      }
    } catch {
      // polling retries
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  const heartbeat = useCallback(
    async (alias: string) => {
      try {
        const response = await fetch(`/api/nearby/rooms/${roomId}/presence`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ alias }),
        });
        const data = await response.json().catch(() => null);
        if (response.ok && data?.success) setOnlineCount(data.onlineCount ?? 0);
      } catch {
        // presence is best-effort
      }
    },
    [roomId]
  );

  useEffect(() => {
    if (status !== "authenticated" || !ageConfirmed) {
      if (status !== "loading") setLoading(false);
      return;
    }
    const alias = loadAlias(roomId);
    setAliasSession(alias);
    void loadMessages();
    void heartbeat(alias.alias);
    const presenceTimer = window.setInterval(() => void heartbeat(alias.alias), 30000);
    return () => window.clearInterval(presenceTimer);
  }, [status, ageConfirmed, roomId, loadMessages, heartbeat]);

  // Socket: append live messages; polling fallback otherwise.
  useEffect(() => {
    if (realtime.status !== "connected") return;
    const socket = realtime.socketRef.current;
    if (!socket) return;
    const onMessage = (data: RoomMessageView) => {
      setMessages((current) =>
        current.some((m) => m.id === data.id) ? current : [...current, data]
      );
    };
    socket.on("room:message", onMessage);
    return () => {
      socket.off("room:message", onMessage);
    };
  }, [realtime.status, realtime.socketRef]);

  useEffect(() => {
    if (realtime.status === "connected") return;
    const timer = window.setInterval(() => void loadMessages(), 4000);
    return () => window.clearInterval(timer);
  }, [realtime.status, loadMessages]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const send = async () => {
    const text = draft.trim();
    if (!text || !aliasSession || sending) return;
    setSending(true);
    try {
      const response = await fetch(`/api/nearby/rooms/${roomId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          alias: aliasSession.alias,
          colorSeed: aliasSession.colorSeed,
          text,
        }),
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
        current.some((m) => m.id === data.message.id)
          ? current
          : [...current, data.message]
      );
      setDraft("");
    } catch {
      toast({ title: "Could not send. Please try again.", variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  if (status === "authenticated" && !ageConfirmed) {
    return (
      <div className="container-page py-16">
        <div className="mx-auto max-w-md rounded-lg border border-border bg-card p-8 text-center shadow-card">
          <span className="mx-auto grid size-14 place-items-center rounded-lg bg-surface-muted text-primary">
            <ShieldAlert className="size-6" aria-hidden />
          </span>
          <h1 className="mt-5 font-display text-h2 text-foreground">{copy.nearby.ageGateTitle}</h1>
          <p className="mt-2 text-small leading-6 text-muted-foreground">
            {copy.connections.ageGateBody}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page flex h-[calc(100dvh-4rem)] max-w-3xl flex-col py-4 sm:py-6">
      <header className="flex items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon" className="rounded-md" aria-label={copy.nearby.title}>
            <Link href={routes.nearby}>
              <ArrowLeft className="size-5" aria-hidden />
            </Link>
          </Button>
          <div>
            <h1 className="font-display text-h3 capitalize text-foreground">
              {roomId.replace(/-/g, " ")}
            </h1>
            <p className="text-caption text-muted-foreground">
              {copy.nearby.onlineNow(onlineCount)} · {copy.nearby.messagesGone}
            </p>
          </div>
        </div>
        {aliasSession ? (
          <p className="hidden items-center gap-2 text-caption text-muted-foreground sm:inline-flex">
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: `hsl(${aliasSession.colorSeed} 45% 55%)` }}
              aria-hidden
            />
            {aliasSession.alias}
          </p>
        ) : null}
      </header>

      <div ref={scrollRef} className="flex-1 overflow-y-auto py-4">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 rounded-lg" />
            ))}
          </div>
        ) : error ? (
          <p className="py-10 text-center text-small text-muted-foreground">{error}</p>
        ) : messages.length === 0 ? (
          <p className="py-10 text-center text-small text-muted-foreground">
            No messages yet. Say hello, kindly.
          </p>
        ) : (
          <div className="space-y-4">
            {messages.map((message) => (
              <motion.div
                key={message.id}
                variants={messageBubble}
                initial="hidden"
                animate="show"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor: `hsl(${message.colorSeed} 45% 55%)`,
                    }}
                    aria-hidden
                  />
                  <span className="text-small font-medium text-foreground">{message.alias}</span>
                  <span className="text-caption text-muted-foreground">
                    {new Date(message.createdAt).toLocaleTimeString("en", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <p className="mt-1 whitespace-pre-wrap pl-[18px] text-small leading-6 text-foreground/90">
                  {message.text}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2 pl-[18px]">
                  <ReactionBar
                    targetType="room_message"
                    targetId={message.id}
                    summaries={reactions.filter(
                      (r) => r.targetType === "room_message" && r.targetId === message.id
                    )}
                    endpoint="/api/nearby/reactions"
                  />
                  {!message.mine && message.authorId ? (
                    <>
                      <ConnectionRequestDialog
                        targetId={message.authorId}
                        trigger={
                          <Button type="button" variant="ghost" size="sm" className="rounded-md text-muted-foreground">
                            {copy.nearby.requestConnect}
                          </Button>
                        }
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="gap-1.5 rounded-md text-muted-foreground"
                        onClick={() =>
                          void muteTarget("room", `${roomId}:${message.alias}`)
                        }
                      >
                        <VolumeX className="size-3.5" aria-hidden />
                        Mute
                      </Button>
                    </>
                  ) : null}
                  <ReportDialog targetType="room_message" targetId={message.id} />
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {status === "authenticated" && ageConfirmed ? (
        <form
          className="flex items-end gap-2 border-t border-border pt-3"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={copy.nearby.composerPlaceholder}
            maxLength={nearbyConfig.maxMessageLength}
            aria-label={copy.nearby.typeMessage}
            className="flex-1"
          />
          <Button
            type="submit"
            className="rounded-md"
            disabled={sending || !draft.trim()}
            aria-label={copy.nearby.send}
          >
            {sending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Send className="size-4" aria-hidden />
            )}
          </Button>
        </form>
      ) : null}
    </div>
  );
}

export default function NearbyRoomPage() {
  return (
    <ErrorBoundary
      label="nearby-room"
      fallback={(
        <div className="container-page py-16 text-center">
          <p className="text-small text-muted-foreground">
            This area could not load. Your messages are safe — please refresh the page.
          </p>
        </div>
      )}
    >
      <NearbyRoomPageInner />
    </ErrorBoundary>
  );
}
