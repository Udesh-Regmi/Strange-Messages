"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AutoFeatureIntro } from "@/components/intro/FeatureIntro";
import { PageHelp } from "@/components/intro/PageHelp";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { MapPin, ShieldAlert, Users } from "lucide-react";

import { CountUp } from "@/components/motion/CountUp";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { copy } from "@/config/copy";
import { nearestCity } from "@/config/nearby";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { RoomInfo } from "@/modules/nearby/nearby.service";

export default function NearbyListPage() {
  const { data: session, status } = useSession();
  const { toast } = useToast();
  const [rooms, setRooms] = useState<RoomInfo[]>([]);
  const [enabled, setEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [consentOpen, setConsentOpen] = useState(false);
  const [highlightCity, setHighlightCity] = useState<string | null>(null);
  const cityRefs = useRef<Record<string, HTMLElement | null>>({});

  const ageConfirmed = Boolean(
    (session?.user as { ageConfirmedAt?: string | null } | undefined)?.ageConfirmedAt
  );

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/nearby/rooms");
      const data = await response.json().catch(() => null);
      if (response.ok && data?.success) {
        setEnabled(data.enabled !== false);
        setRooms(data.rooms ?? []);
      }
    } catch {
      // empty state
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === "authenticated" && ageConfirmed) {
      void load();
      const timer = window.setInterval(() => void load(), 30000);
      return () => window.clearInterval(timer);
    }
    if (status !== "loading") setLoading(false);
  }, [status, ageConfirmed, load]);

  const grouped = useMemo(() => {
    const map = new Map<string, RoomInfo[]>();
    for (const room of rooms.filter((r) => r.kind === "area")) {
      const city = room.city ?? "Nearby";
      const list = map.get(city) ?? [];
      list.push(room);
      map.set(city, list);
    }
    return [...map.entries()];
  }, [rooms]);

  const topicRooms = rooms.filter((r) => r.kind === "topic");
  const totalOnline = rooms.reduce((sum, r) => sum + r.onlineCount, 0);

  const suggestArea = () => {
    setConsentOpen(false);
    if (!("geolocation" in navigator)) {
      toast({ title: copy.location.unsupported, variant: "destructive" });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        // Coordinates stay on this device — only the matched city is used.
        const city = nearestCity(position.coords.latitude, position.coords.longitude);
        if (!city) {
          toast({ title: copy.location.denied });
          return;
        }
        setHighlightCity(city);
        toast({ title: copy.nearby.suggested(city) });
        requestAnimationFrame(() => {
          cityRefs.current[city]?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      },
      () => toast({ title: copy.location.denied }),
      { maximumAge: 600000 }
    );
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
    <div className="container-page py-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-3">
          <Badge variant="brand" className="rounded-full px-3 py-1">
            <MapPin className="size-3" aria-hidden />
            {copy.nearby.title}
          </Badge>
          <div className="flex items-start gap-2">
          <h1 className="font-display text-h1">{copy.nearby.title}</h1>
          <AutoFeatureIntro feature="nearby-chat" />
          <PageHelp feature="nearby-chat" />
        </div>
          <p className="max-w-xl text-small leading-6 text-muted-foreground">{copy.nearby.body}</p>
          <p className="inline-flex items-center gap-2 text-small text-muted-foreground">
            <Users className="size-4 text-primary" aria-hidden />
            <CountUp value={totalOnline} /> {copy.nearby.onlineNow(totalOnline).replace(/^\d+ /, "")}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="rounded-md"
          onClick={() => setConsentOpen(true)}
        >
          <MapPin className="size-4" aria-hidden />
          {copy.nearby.suggestArea}
        </Button>
      </div>

      {loading ? (
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-lg" />
          ))}
        </div>
      ) : !enabled ? (
        <div className="mt-10 rounded-lg border border-dashed border-border bg-surface-muted px-6 py-14 text-center">
          <p className="text-small text-muted-foreground">{copy.nearby.unavailable}</p>
        </div>
      ) : (
        <>
          {grouped.map(([city, cityRooms]) => (
            <section
              key={city}
              ref={(el) => {
                cityRefs.current[city] = el;
              }}
              className={cn(
                "mt-10 scroll-mt-24 rounded-lg p-1 transition-colors",
                highlightCity === city && "bg-primary/5 ring-1 ring-primary/30"
              )}
            >
              <h2 className="font-display text-h3 text-foreground">{city}</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {cityRooms.map((room) => (
                  <Link
                    key={room.id}
                    href={`/nearby/${room.id}`}
                    className={cn(
                      "rounded-lg border border-border bg-card p-5 shadow-card card-hover",
                      room.isMine && "border-primary/40"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium text-foreground">{room.label}</p>
                      {room.isMine ? (
                        <Badge variant="soft" className="rounded-full">
                          {copy.nearby.yourArea}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-2 inline-flex items-center gap-1.5 text-caption text-muted-foreground">
                      <span className="size-1.5 rounded-full bg-success" aria-hidden />
                      <CountUp value={room.onlineCount} /> {copy.nearby.onlineNow(room.onlineCount).replace(/^\d+ /, "")}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          ))}

          {topicRooms.length > 0 ? (
            <section className="mt-12">
              <h2 className="font-display text-h3 text-foreground">{copy.nearby.topicRooms}</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {topicRooms.map((room) => (
                  <Link
                    key={room.id}
                    href={`/nearby/${room.id}`}
                    className="rounded-lg border border-border bg-card p-5 shadow-card card-hover"
                  >
                    <p className="font-medium text-foreground">{room.label}</p>
                    <p className="mt-2 inline-flex items-center gap-1.5 text-caption text-muted-foreground">
                      <span className="size-1.5 rounded-full bg-success" aria-hidden />
                      <CountUp value={room.onlineCount} />
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          <p className="mt-10 text-caption text-muted-foreground">{copy.nearby.messagesGone}</p>
        </>
      )}

      <AlertDialog open={consentOpen} onOpenChange={setConsentOpen}>
        <AlertDialogContent className="rounded-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>{copy.nearby.suggestConsentTitle}</AlertDialogTitle>
            <AlertDialogDescription>{copy.nearby.suggestConsentBody}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{copy.nearby.cancel}</AlertDialogCancel>
            <AlertDialogAction onClick={suggestArea}>{copy.nearby.allow}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
