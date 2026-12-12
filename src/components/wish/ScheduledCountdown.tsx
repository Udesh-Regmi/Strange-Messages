"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

import { copy } from "@/config/copy";

function parts(targetMs: number, nowMs: number) {
  const diff = Math.max(0, targetMs - nowMs);
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return { days, hours, minutes, seconds };
}

export function ScheduledCountdown({
  recipientName,
  scheduledFor,
}: {
  recipientName: string;
  scheduledFor: string;
}) {
  const targetMs = new Date(scheduledFor).getTime();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const { days, hours, minutes, seconds } = parts(targetMs, now);
  const units = [
    { value: days, label: copy.scheduled.day },
    { value: hours, label: copy.scheduled.hour },
    { value: minutes, label: copy.scheduled.minute },
    { value: seconds, label: copy.scheduled.second },
  ];

  return (
    <div className="container-page flex min-h-[60vh] items-center justify-center py-16">
      <div className="w-full max-w-md rounded-lg border border-border bg-card p-8 text-center shadow-card">
        <span className="mx-auto grid size-14 place-items-center rounded-lg bg-surface-muted text-primary">
          <Clock className="size-6" aria-hidden />
        </span>
        <h1 className="mt-5 font-display text-h2 text-foreground">{copy.scheduled.title}</h1>
        <p className="mt-2 text-small leading-6 text-muted-foreground">
          {copy.scheduled.body(recipientName)}
        </p>
        <div className="mt-6 grid grid-cols-4 gap-2" role="timer" aria-label={copy.scheduled.title}>
          {units.map((unit) => (
            <div key={unit.label} className="rounded-lg border border-border bg-surface-muted px-2 py-3">
              <p className="font-display text-h2 text-foreground">{unit.value}</p>
              <p className="text-caption text-muted-foreground">{unit.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
