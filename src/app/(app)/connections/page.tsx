"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AutoFeatureIntro } from "@/components/intro/FeatureIntro";
import { PageHelp } from "@/components/intro/PageHelp";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { motion } from "framer-motion";
import { ArrowRight, Ban, ShieldAlert, Users } from "lucide-react";

import { ConnectionRequestDialog } from "@/components/connection/ConnectionRequestDialog";
import { VibeCard } from "@/components/vibe/VibeCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { areas } from "@/config/areas";
import { allInterests } from "@/config/interests";
import { vibeConfig } from "@/config/vibe";
import { copy } from "@/config/copy";
import { routes } from "@/config/site";
import { useSafetyActions } from "@/hooks/useSafetyActions";
import { listItem, staggerContainer } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { VibeCardView } from "@/lib/vibe";
import type {
  ConnectionView,
  SuggestionView,
} from "@/modules/connection/connection.service";

type TabId = "suggestions" | "received" | "sent" | "connected" | "blocked";

type BlockedEntry = {
  userId: string;
  createdAt: string;
  card: VibeCardView | null;
};

export default function ConnectionsPage() {
  const { data: session, status } = useSession();
  const { unblockUser } = useSafetyActions();
  const [tab, setTab] = useState<TabId>("suggestions");

  // Deep links from the navbar: ?tab=suggestions|received|sent|connected|blocked
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("tab");
    const valid: TabId[] = ["suggestions", "received", "sent", "connected", "blocked"];
    if (param && (valid as string[]).includes(param)) {
      setTab(param as TabId);
    }
  }, []);
  const [suggestions, setSuggestions] = useState<SuggestionView[]>([]);
  const [shownToday, setShownToday] = useState(0);
  const [dailyLimit, setDailyLimit] = useState(10);
  const [received, setReceived] = useState<ConnectionView[]>([]);
  const [sent, setSent] = useState<ConnectionView[]>([]);
  const [connected, setConnected] = useState<ConnectionView[]>([]);
  const [blocked, setBlocked] = useState<BlockedEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [areaFilter, setAreaFilter] = useState("");
  const [interestFilter, setInterestFilter] = useState("");
  const [lookingFilter, setLookingFilter] = useState("");

  const ageConfirmedAt = (session?.user as { ageConfirmedAt?: string | null } | undefined)
    ?.ageConfirmedAt;
  const isAgeConfirmed = Boolean(ageConfirmedAt);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sugRes, recRes, sentRes, connRes, blockRes] = await Promise.all([
        fetch("/api/connections?tab=suggestions"),
        fetch("/api/connections?tab=received"),
        fetch("/api/connections?tab=sent"),
        fetch("/api/connections?tab=connected"),
        fetch("/api/connections/blocked"),
      ]);
      const [sug, rec, sentData, conn, block] = await Promise.all([
        sugRes.json().catch(() => null),
        recRes.json().catch(() => null),
        sentRes.json().catch(() => null),
        connRes.json().catch(() => null),
        blockRes.json().catch(() => null),
      ]);
      if (sug?.success) {
        setSuggestions(sug.suggestions ?? []);
        setShownToday(sug.shownToday ?? 0);
        setDailyLimit(sug.dailyLimit ?? 10);
      }
      if (rec?.success) setReceived(rec.connections ?? []);
      if (sentData?.success) setSent(sentData.connections ?? []);
      if (conn?.success) setConnected(conn.connections ?? []);
      if (block?.success) setBlocked(block.blocked ?? []);
    } catch {
      // empty states render
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === "authenticated" && isAgeConfirmed) void loadAll();
    else if (status !== "loading") setLoading(false);
  }, [status, isAgeConfirmed, loadAll]);

  const filteredSuggestions = useMemo(
    () =>
      suggestions.filter((s) => {
        if (areaFilter && s.card.area !== areaFilter) return false;
        if (lookingFilter && s.card.lookingFor !== lookingFilter) return false;
        if (interestFilter && !s.card.interests.includes(interestFilter)) return false;
        return true;
      }),
    [suggestions, areaFilter, interestFilter, lookingFilter]
  );

  const act = async (connectionId: string, action: "accept" | "decline" | "end") => {
    try {
      await fetch(`/api/connections/${connectionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      await loadAll();
      if (action === "accept") setTab("connected");
    } catch {
      // state refresh shows truth
    }
  };

  if (status === "authenticated" && !isAgeConfirmed) {
    return (
      <div className="container-page py-16">
        <div className="mx-auto max-w-md rounded-lg border border-border bg-card p-8 text-center shadow-card">
          <span className="mx-auto grid size-14 place-items-center rounded-lg bg-surface-muted text-primary">
            <ShieldAlert className="size-6" aria-hidden />
          </span>
          <h1 className="mt-5 font-display text-h2 text-foreground">
            {copy.connections.ageGateTitle}
          </h1>
          <p className="mt-2 text-small leading-6 text-muted-foreground">
            {copy.connections.ageGateBody}
          </p>
        </div>
      </div>
    );
  }

  const tabs: { id: TabId; label: string; count?: number }[] = [
    { id: "suggestions", label: copy.connections.tabs.suggestions },
    {
      id: "received",
      label: copy.connections.tabs.received,
      count: received.length,
    },
    { id: "sent", label: copy.connections.tabs.sent },
    { id: "connected", label: copy.connections.tabs.connected, count: connected.length },
    { id: "blocked", label: copy.connections.tabs.blocked },
  ];

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="space-y-3">
        <Badge variant="brand" className="rounded-full px-3 py-1">
          <Users className="size-3" aria-hidden />
          {copy.connections.title}
        </Badge>
        <div className="flex items-start gap-2">
          <h1 className="font-display text-h1">{copy.connections.title}</h1>
          <AutoFeatureIntro feature="connections" />
          <PageHelp feature="connections" />
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-1.5" role="tablist" aria-label={copy.connections.title}>
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={cn(
              "relative rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground",
              tab === item.id && "bg-foreground text-background hover:bg-foreground hover:text-background"
            )}
          >
            {item.label}
            {item.count ? (
              <span className="ml-2 rounded-full bg-primary px-1.5 py-0.5 text-caption font-semibold text-primary-foreground">
                {item.count}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-56 rounded-lg" />
            ))}
          </div>
        ) : tab === "suggestions" ? (
          <SuggestionsSection
            suggestions={filteredSuggestions}
            hasAny={suggestions.length > 0}
            shownToday={shownToday}
            dailyLimit={dailyLimit}
            areaFilter={areaFilter}
            interestFilter={interestFilter}
            lookingFilter={lookingFilter}
            onArea={setAreaFilter}
            onInterest={setInterestFilter}
            onLooking={setLookingFilter}
            onSent={() => void loadAll()}
          />
        ) : tab === "received" ? (
          received.length === 0 ? (
            <EmptyState text="No requests waiting." />
          ) : (
            <div className="space-y-4">
              {received.map((conn) => (
                <RequestCard
                  key={conn.id}
                  conn={conn}
                  onAccept={() => void act(conn.id, "accept")}
                  onDecline={() => void act(conn.id, "decline")}
                />
              ))}
            </div>
          )
        ) : tab === "sent" ? (
          sent.length === 0 ? (
            <EmptyState text="No sent requests yet." />
          ) : (
            <div className="space-y-3">
              {sent.map((conn) => (
                <div
                  key={conn.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-4 shadow-card"
                >
                  <div className="min-w-0">
                    <p className="truncate text-small font-medium text-foreground">
                      {conn.otherCard?.nickname || conn.otherAlias}
                    </p>
                    <p className="text-caption text-muted-foreground">
                      {conn.status === "pending"
                        ? "Waiting for a reply"
                        : conn.status === "unavailable"
                          ? copy.connections.unavailable
                          : "Ended"}
                    </p>
                  </div>
                  <Badge variant="soft">{conn.status}</Badge>
                </div>
              ))}
            </div>
          )
        ) : tab === "connected" ? (
          connected.length === 0 ? (
            <EmptyState text="No connections yet. Say hello to a suggestion to start one." />
          ) : (
            <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-3">
              {connected.map((conn) => (
                <motion.div key={conn.id} variants={listItem}>
                  <Link
                    href={`/connections/${conn.id}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-4 shadow-card card-hover"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-display text-h3 text-foreground">
                        {conn.otherCard?.nickname || conn.otherAlias}
                      </p>
                      <p className="text-caption text-muted-foreground">
                        {copy.connections.reveal.progressLabel}:{" "}
                        {conn.mutualLevel === 0
                          ? copy.connections.reveal.level0
                          : conn.mutualLevel === 1
                            ? copy.connections.reveal.level1
                            : copy.connections.reveal.level2}
                      </p>
                      {conn.sharedInterestLabels.length > 0 ? (
                        <p className="mt-1 truncate text-caption text-muted-foreground">
                          {copy.connections.sharedInterests}: {conn.sharedInterestLabels.slice(0, 3).join(", ")}
                        </p>
                      ) : null}
                    </div>
                    <ArrowRight className="size-4 shrink-0 text-primary" aria-hidden />
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          )
        ) : blocked.length === 0 ? (
          <EmptyState text={copy.connections.blockedEmpty} />
        ) : (
          <div className="space-y-3">
            {blocked.map((entry) => (
              <div
                key={entry.userId}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-4 shadow-card"
              >
                <p className="truncate text-small font-medium text-foreground">
                  {entry.card?.nickname || entry.card?.username || "Blocked user"}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-md"
                  onClick={async () => {
                    if (await unblockUser(entry.userId)) void loadAll();
                  }}
                >
                  <Ban className="size-3.5" aria-hidden />
                  {copy.connections.unblock}
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function SuggestionsSection(props: {
  suggestions: SuggestionView[];
  hasAny: boolean;
  shownToday: number;
  dailyLimit: number;
  areaFilter: string;
  interestFilter: string;
  lookingFilter: string;
  onArea: (v: string) => void;
  onInterest: (v: string) => void;
  onLooking: (v: string) => void;
  onSent: () => void;
}) {
  const done = props.shownToday >= props.dailyLimit;
  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-2">
        <FilterSelect
          label={copy.connections.filters.area}
          value={props.areaFilter}
          onChange={props.onArea}
          options={[
            { value: "", label: copy.connections.filters.all },
            ...areas.map((a) => ({ value: a.id, label: a.label })),
          ]}
        />
        <FilterSelect
          label={copy.connections.filters.interest}
          value={props.interestFilter}
          onChange={props.onInterest}
          options={[
            { value: "", label: copy.connections.filters.all },
            ...allInterests.map((i) => ({ value: i.id, label: i.label })),
          ]}
        />
        <FilterSelect
          label={copy.connections.filters.lookingFor}
          value={props.lookingFilter}
          onChange={props.onLooking}
          options={[
            { value: "", label: copy.connections.filters.all },
            ...vibeConfig.lookingForOptions.map((o) => ({ value: o.id, label: o.label })),
          ]}
        />
      </div>

      {done || !props.hasAny ? (
        <div className="rounded-lg border border-dashed border-border bg-surface-muted px-6 py-14 text-center">
          <h2 className="font-display text-h2 text-foreground">
            {done ? copy.connections.doneToday : copy.connections.suggestionsEmpty}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-small leading-6 text-muted-foreground">
            {copy.connections.doneTodayBody}
          </p>
        </div>
      ) : props.suggestions.length === 0 ? (
        <EmptyState text="No one matches those filters today." />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {props.suggestions.map((suggestion) => (
            <div key={suggestion.userId} className="space-y-3">
              <VibeCard card={suggestion.card} size="md" />
              <div className="flex items-center justify-between gap-3 px-1">
                <div className="min-w-0">
                  {suggestion.sharedInterestLabels.length > 0 ? (
                    <p className="truncate text-caption text-muted-foreground">
                      {copy.connections.sharedInterests}:{" "}
                      <span className="font-medium text-primary">
                        {suggestion.sharedInterestLabels.slice(0, 3).join(", ")}
                      </span>
                    </p>
                  ) : (
                    <p className="text-caption text-muted-foreground">—</p>
                  )}
                  <p className="text-caption text-muted-foreground">
                    {suggestion.matchScore} {copy.connections.matchScore}
                  </p>
                </div>
                <ConnectionRequestDialog targetId={suggestion.userId} onSent={props.onSent} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="inline-flex items-center gap-2 text-caption font-medium text-muted-foreground">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {options.map((option) => (
          <option key={option.value || "all"} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function RequestCard({
  conn,
  onAccept,
  onDecline,
}: {
  conn: ConnectionView;
  onAccept: () => void;
  onDecline: () => void;
}) {
  return (
    <div className="space-y-4 rounded-lg border border-border bg-card p-5 shadow-card">
      {conn.otherCard ? (
        <VibeCard card={conn.otherCard} size="sm" />
      ) : (
        <p className="font-display text-h3 text-foreground">{conn.otherAlias}</p>
      )}
      {conn.icebreaker ? (
        <p className="rounded-lg bg-surface-muted p-3 text-small leading-6 text-foreground">
          “{conn.icebreaker.text}”
        </p>
      ) : null}
      {conn.note ? (
        <p className="whitespace-pre-wrap text-small leading-6 text-muted-foreground">{conn.note}</p>
      ) : null}
      <div className="flex gap-2">
        <Button type="button" className="rounded-md" onClick={onAccept}>
          {copy.connections.accept}
        </Button>
        <Button type="button" variant="outline" className="rounded-md" onClick={onDecline}>
          {copy.connections.decline}
        </Button>
      </div>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-surface-muted px-6 py-14 text-center">
      <p className="text-small text-muted-foreground">{text}</p>
      <Button asChild variant="outline" className="mt-5 rounded-md">
        <Link href={routes.vibeCardEdit}>Create your Vibe Card</Link>
      </Button>
    </div>
  );
}
