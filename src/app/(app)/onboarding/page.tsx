"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowRight, Check, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { areas } from "@/config/areas";
import { allInterests } from "@/config/interests";
import { vibeConfig } from "@/config/vibe";
import { copy } from "@/config/copy";
import { routes } from "@/config/site";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { motionTokens } from "@/lib/motion";
import { motion } from "framer-motion";

export default function OnboardingPage() {
  const router = useRouter();
  const { data: session, status, update } = useSession();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [ageBusy, setAgeBusy] = useState(false);
  const [interests, setInterests] = useState<string[]>([]);
  const [area, setArea] = useState("");
  const [nickname, setNickname] = useState("");
  const [saving, setSaving] = useState(false);

  const username = (session?.user as { username?: string } | undefined)?.username ?? "";

  const confirmAge = async () => {
    setAgeBusy(true);
    try {
      const response = await fetch("/api/safety/age-confirm", { method: "POST" });
      if (!response.ok) throw new Error("failed");
      await update({});
      setStep(2);
    } catch {
      toast({ title: "Could not save. Please try again.", variant: "destructive" });
    } finally {
      setAgeBusy(false);
    }
  };

  const toggleInterest = (id: string) => {
    setInterests((current) => {
      if (current.includes(id)) return current.filter((i) => i !== id);
      if (current.length >= vibeConfig.maxInterests) return current;
      return [...current, id];
    });
  };

  const finish = async () => {
    setSaving(true);
    try {
      const response = await fetch("/api/vibe-card/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.toLowerCase(),
          nickname: nickname.trim() || undefined,
          area: area || undefined,
          interests,
          photoMode: "clear",
          visibility: "public",
          fieldVisibility: {},
        }),
      });
      if (!response.ok) throw new Error("failed");
      toast({ title: copy.onboarding.saved });
      router.push(routes.dashboard);
    } catch {
      toast({ title: copy.vibeCard.saveFailed, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (status !== "authenticated") {
    return (
      <div className="container-page flex min-h-[60vh] items-center justify-center py-16">
        <div className="max-w-md rounded-lg border border-border bg-card p-8 text-center shadow-card">
          <h1 className="font-display text-h2 text-foreground">{copy.onboarding.title}</h1>
          <p className="mt-2 text-small text-muted-foreground">{copy.wishForm.signInBody}</p>
          <Button asChild className="mt-6 rounded-md">
            <Link href={routes.signIn}>{copy.common.signIn}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page max-w-2xl py-10 sm:py-14">
      <div className="space-y-3">
        <p className="text-caption font-semibold uppercase tracking-[0.18em] text-primary">
          {copy.onboarding.stepOf(step)}
        </p>
        <div className="flex gap-1.5" aria-hidden>
          {[1, 2, 3].map((s) => (
            <motion.span
              key={s}
              animate={{ scaleY: step >= s ? 1 : 0.6, opacity: step >= s ? 1 : 0.4 }}
              transition={motionTokens.spring.soft}
              className={cn("h-1.5 flex-1 rounded-full", step >= s ? "bg-primary" : "bg-surface-strong")}
            />
          ))}
        </div>
      </div>

      <div className="mt-8 rounded-lg border border-border bg-card p-6 shadow-card sm:p-8">
        {step === 1 ? (
          <div className="space-y-4">
            <h1 className="font-display text-h2 text-foreground">{copy.onboarding.ageTitle}</h1>
            <p className="text-small leading-6 text-muted-foreground">{copy.onboarding.ageBody}</p>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button type="button" className="rounded-md" onClick={() => void confirmAge()} disabled={ageBusy}>
                {ageBusy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
                {copy.onboarding.ageConfirm}
              </Button>
              <Button type="button" variant="ghost" className="rounded-md text-muted-foreground" onClick={() => router.push(routes.dashboard)}>
                {copy.onboarding.skip}
              </Button>
            </div>
          </div>
        ) : step === 2 ? (
          <div className="space-y-6">
            <div>
              <h1 className="font-display text-h2 text-foreground">{copy.onboarding.interestsTitle}</h1>
              <p className="mt-1 text-small text-muted-foreground">{copy.onboarding.interestsBody}</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {allInterests.map((interest) => {
                const active = interests.includes(interest.id);
                return (
                  <button
                    key={interest.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleInterest(interest.id)}
                    className={cn(
                      "rounded-full border border-border px-3 py-1.5 text-caption font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground",
                      active && "border-primary/50 bg-primary/10 text-primary"
                    )}
                  >
                    {interest.label}
                  </button>
                );
              })}
            </div>
            <div className="space-y-2">
              <Label htmlFor="onboarding-area">{copy.onboarding.areaTitle}</Label>
              <p className="text-caption text-muted-foreground">{copy.onboarding.areaBody}</p>
              <select
                id="onboarding-area"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">—</option>
                {areas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <Button type="button" className="rounded-md" onClick={() => setStep(3)}>
                {copy.onboarding.next}
                <ArrowRight className="size-4" aria-hidden />
              </Button>
              <Button type="button" variant="ghost" className="rounded-md text-muted-foreground" onClick={() => router.push(routes.dashboard)}>
                {copy.onboarding.skip}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <h1 className="font-display text-h2 text-foreground">{copy.onboarding.cardTitle}</h1>
              <p className="mt-1 text-small text-muted-foreground">{copy.onboarding.cardBody}</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="onboarding-nickname">{copy.onboarding.nicknameLabel}</Label>
              <Input
                id="onboarding-nickname"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                maxLength={vibeConfig.limits.nickname}
                placeholder="Alex"
              />
              <p className="text-caption text-muted-foreground">
                @{username} · {copy.onboarding.saved}
              </p>
            </div>
            <div className="flex gap-2">
              <Button type="button" className="rounded-md" onClick={() => void finish()} disabled={saving}>
                {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
                {copy.onboarding.finish}
              </Button>
              <Button type="button" variant="ghost" className="rounded-md text-muted-foreground" onClick={() => router.push(routes.dashboard)}>
                {copy.onboarding.skip}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
