"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { AutoFeatureIntro } from "@/components/intro/FeatureIntro";
import { PageHelp } from "@/components/intro/PageHelp";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Camera, ImagePlus, Loader2, Send, X } from "lucide-react";

import { VibeCard } from "@/components/vibe/VibeCard";
import { SharePosterButton } from "@/components/share/SharePosterButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { copy } from "@/config/copy";
import { routes } from "@/config/site";
import { areas } from "@/config/areas";
import { allInterests } from "@/config/interests";
import { vibeConfig, type VibeFieldKey } from "@/config/vibe";
import { useToast } from "@/hooks/use-toast";
import { useUploadThing } from "@/lib/uploadthing";
import { motionTokens } from "@/lib/motion";
import { toVibeCardView, type VibeCardRaw } from "@/lib/vibe";
import { cn } from "@/lib/utils";

type FormState = Required<
  Pick<VibeCardRaw, "username" | "interests" | "photoMode" | "visibility" | "fieldVisibility">
> &
  Omit<VibeCardRaw, "username" | "interests" | "photoMode" | "visibility" | "fieldVisibility">;

const emptyForm: FormState = {
  username: "",
  interests: [],
  photoMode: "clear",
  visibility: "public",
  fieldVisibility: {},
};

const C = copy.vibeConversation;

const stepIds = [
  "username",
  "nickname",
  "ageRange",
  "area",
  "favoriteSong",
  "greenFlag",
  "prompt",
  "promptAnswer",
  "lookingFor",
  "interests",
  "photo",
  "visibility",
  "ask",
  "review",
] as const;
type StepId = (typeof stepIds)[number];

const optionalSteps = new Set<StepId>([
  "nickname", "ageRange", "area", "favoriteSong", "greenFlag", "promptAnswer", "lookingFor", "interests", "photo",
]);

function FieldSwitch({
  field,
  value,
  onChange,
}: {
  field: VibeFieldKey;
  value: Partial<Record<VibeFieldKey, boolean>>;
  onChange: (next: Partial<Record<VibeFieldKey, boolean>>) => void;
}) {
  return (
    <label className="inline-flex shrink-0 items-center gap-2 text-caption text-muted-foreground">
      <Switch
        checked={value[field] !== false}
        onCheckedChange={(checked) => onChange({ ...value, [field]: checked })}
        aria-label={copy.vibeCard.showField}
      />
      {copy.vibeCard.showField}
    </label>
  );
}

export default function VibeCardEditorPage() {
  const { data: session, status } = useSession();
  const { toast } = useToast();
  const { startUpload } = useUploadThing("wishImageUploader");
  const [form, setForm] = useState<FormState>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
  const [allowQuestions, setAllowQuestions] = useState(true);
  const [requireLogin, setRequireLogin] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [visited, setVisited] = useState<Set<number>>(new Set([0]));
  const chatRef = useRef<HTMLDivElement>(null);

  const patch = useCallback((part: Partial<FormState>) => {
    setForm((current) => ({ ...current, ...part }));
  }, []);

  const currentStep: StepId = stepIds[stepIndex];
  const isLast = stepIndex === stepIds.length - 1;

  useEffect(() => {
    if (status !== "authenticated") {
      setLoading(false);
      return;
    }
    let cancelled = false;
    const load = async () => {
      try {
        const [cardRes, settingsRes] = await Promise.all([
          fetch("/api/vibe-card/me"),
          fetch("/api/me/settings"),
        ]);
        const cardData = await cardRes.json().catch(() => null);
        const settingsData = await settingsRes.json().catch(() => null);
        if (cancelled) return;
        if (cardData?.card) {
          setForm({ ...emptyForm, ...cardData.card });
        } else {
          const authUsername = (session?.user as { username?: string } | undefined)?.username;
          if (authUsername) setForm((f) => ({ ...f, username: authUsername }));
        }
        if (settingsData?.settings) {
          setAllowQuestions(settingsData.settings.allowAnonQuestions ?? true);
          setRequireLogin(settingsData.settings.anonRequireLogin ?? false);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [status, session]);

  useEffect(() => {
    const username = form.username.trim().toLowerCase();
    if (username.length < vibeConfig.usernameMinLength) {
      setUsernameAvailable(null);
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/vibe-card/check-username?username=${encodeURIComponent(username)}`
        );
        const data = await res.json().catch(() => null);
        setUsernameAvailable(Boolean(data?.available));
      } catch {
        setUsernameAvailable(null);
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [form.username]);

  useEffect(() => {
    const el = chatRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [stepIndex, form]);

  const onPhoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await startUpload([file]);
      if (!uploaded?.[0]?.url) throw new Error("upload failed");
      patch({ photoUrl: uploaded[0].url });
    } catch (error) {
      toast({
        title: "Photo upload failed. Please try again.",
        description: error instanceof Error && error.message ? error.message : undefined,
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const toggleInterest = (id: string) => {
    setForm((current) => {
      const has = current.interests.includes(id);
      if (!has && current.interests.length >= vibeConfig.maxInterests) return current;
      return {
        ...current,
        interests: has
          ? current.interests.filter((i) => i !== id)
          : [...current.interests, id],
      };
    });
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload = {
        ...form,
        username: form.username.trim().toLowerCase(),
        nickname: form.nickname?.trim() || undefined,
        favoriteSong: form.favoriteSong?.trim() || undefined,
        greenFlag: form.greenFlag?.trim() || undefined,
        promptAnswer: form.promptAnswer?.trim() || undefined,
        photoUrl: form.photoUrl || "",
      };
      const response = await fetch("/api/vibe-card/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        toast({
          title: copy.vibeCard.saveFailed,
          description: data?.message,
          variant: "destructive",
        });
        return;
      }
      if (data.card) setForm({ ...emptyForm, ...data.card });
      await fetch("/api/me/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          allowAnonQuestions: allowQuestions,
          anonRequireLogin: requireLogin,
        }),
      }).catch(() => null);
      toast({ title: copy.vibeCard.saved, description: C.statusPending });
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
          <h1 className="font-display text-h2 text-foreground">{copy.vibeCard.editorTitle}</h1>
          <p className="mt-2 text-small leading-6 text-muted-foreground">
            {copy.wishForm.signInBody}
          </p>
          <Button asChild className="mt-6 rounded-md">
            <Link href={routes.signIn}>{copy.common.signIn}</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container-page grid gap-6 py-10 lg:grid-cols-[1.15fr_0.85fr]">
        <Skeleton className="h-96 rounded-lg" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
    );
  }

  const fv = form.fieldVisibility;
  const setFv = (next: FormState["fieldVisibility"]) => patch({ fieldVisibility: next });
  const preview = toVibeCardView(form);
  const q = C.questions[currentStep];

  function answerFor(step: StepId): string {
    switch (step) {
      case "username": return form.username ? `@${form.username}` : "";
      case "nickname": return form.nickname ?? "";
      case "ageRange": return form.ageRange ?? "";
      case "area": return areas.find((a) => a.id === form.area)?.label ?? "";
      case "favoriteSong": return form.favoriteSong ?? "";
      case "greenFlag": return form.greenFlag ?? "";
      case "prompt": return vibeConfig.prompts.find((p) => p.id === form.promptId)?.text ?? "";
      case "promptAnswer": return form.promptAnswer ?? "";
      case "lookingFor": return vibeConfig.lookingForOptions.find((o) => o.id === form.lookingFor)?.label ?? "";
      case "interests": return form.interests.length ? `${form.interests.length} picked` : "";
      case "photo": return form.photoUrl ? "Photo added" : "";
      case "visibility": return form.visibility === "private" ? "Private" : "Public after approval";
      case "ask": return allowQuestions ? "Questions on" : "Questions off";
      case "review": return "";
    }
  }

  function canContinue(): boolean {
    if (currentStep === "username") {
      return form.username.trim().length >= vibeConfig.usernameMinLength && usernameAvailable !== false;
    }
    return true;
  }

  function goNext() {
    if (!canContinue() || isLast) return;
    const next = stepIndex + 1;
    setStepIndex(next);
    setVisited((v) => new Set(v).add(next));
  }

  function goBack() {
    setStepIndex((i) => Math.max(0, i - 1));
  }

  function jumpTo(index: number) {
    setStepIndex(index);
    setVisited((v) => new Set(v).add(index));
  }

  const statusBanner =
    form.moderationStatus === "approved"
      ? { text: C.statusApproved, tone: "border-success/40 bg-success/5 text-success" }
      : form.moderationStatus === "rejected"
        ? { text: C.statusRejected, tone: "border-destructive/40 bg-destructive/5 text-destructive" }
        : form.username
          ? { text: C.statusPending, tone: "border-border bg-surface-muted text-muted-foreground" }
          : null;

  const fieldLabels: Record<VibeFieldKey, string> = {
    nickname: copy.vibeCard.nickname,
    ageRange: copy.vibeCard.ageRange,
    area: copy.vibeCard.area,
    favoriteSong: copy.vibeCard.favoriteSong,
    greenFlag: copy.vibeCard.greenFlag,
    promptAnswer: copy.vibeCard.promptAnswer,
    lookingFor: copy.vibeCard.lookingFor,
    interests: copy.vibeCard.interests,
    photo: copy.vibeCard.photo,
  };

  const chipClass = (active: boolean) =>
    cn(
      "rounded-full border border-border px-3 py-1.5 text-caption font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground",
      active && "border-primary/50 bg-primary/10 text-primary",
    );

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="space-y-3">
        <Badge variant="brand" className="rounded-full px-3 py-1">
          {copy.vibeCard.editorTitle}
        </Badge>
        <div className="flex items-start gap-2">
          <h1 className="text-balance font-display text-h1">{copy.vibeCard.editorTitle}</h1>
          <AutoFeatureIntro feature="vibe-card" />
          <PageHelp feature="vibe-card" />
        </div>
        <p className="max-w-xl text-small leading-6 text-muted-foreground">
          {copy.vibeCard.editorBody}
        </p>
      </div>

      {statusBanner ? (
        <p className={cn("mt-5 rounded-lg border px-4 py-3 text-small", statusBanner.tone)} role="status">
          {statusBanner.text}
        </p>
      ) : null}

      {/* Progress */}
      <div className="mt-8" aria-label={C.stepOf(stepIndex + 1, stepIds.length)}>
        <div className="h-1.5 overflow-hidden rounded-full bg-surface-strong">
          <motion.div
            className="h-full rounded-full bg-primary"
            animate={{ width: `${((stepIndex + 1) / stepIds.length) * 100}%` }}
            transition={{ duration: motionTokens.duration.base, ease: [...motionTokens.ease.out] }}
          />
        </div>
        <p className="mt-2 text-caption text-muted-foreground">
          {C.stepOf(stepIndex + 1, stepIds.length)}
        </p>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Conversation */}
        <section className="overflow-hidden rounded-lg border border-border bg-card shadow-card" aria-label={copy.vibeCard.editorTitle}>
          <div ref={chatRef} className="max-h-[52vh] space-y-3 overflow-y-auto p-5 sm:p-6">
            <motion.div
              initial={{ opacity: 0, y: motionTokens.distance.sm }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: motionTokens.duration.base }}
              className="max-w-[85%] rounded-lg rounded-bl-sm border border-border bg-surface-muted p-4"
            >
              <p className="text-small leading-6 text-foreground">{C.intro}</p>
            </motion.div>

            {stepIds.slice(0, stepIndex + 1).map((id, index) => {
              const question = C.questions[id];
              const answer = answerFor(id);
              const isCurrent = index === stepIndex;
              return (
                <motion.div
                  key={id}
                  initial={{ opacity: 0, y: motionTokens.distance.sm }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: motionTokens.duration.base, ease: [...motionTokens.ease.out] }}
                  className="space-y-3"
                >
                  <div className="max-w-[85%] rounded-lg rounded-bl-sm border border-border bg-surface-muted p-4">
                    <p className="text-small leading-6 text-foreground">{question.q}</p>
                    <p className="mt-1 text-caption text-muted-foreground">{question.hint}</p>
                    {!isCurrent && visited.has(index) ? (
                      <button
                        type="button"
                        onClick={() => jumpTo(index)}
                        className="mt-2 text-caption font-medium text-primary hover:underline"
                      >
                        {C.edit}
                      </button>
                    ) : null}
                  </div>
                  {answer && !isCurrent ? (
                    <div className="ml-auto max-w-[85%] rounded-lg rounded-br-sm bg-primary/10 p-4">
                      <p className="text-small leading-6 text-foreground">{answer}</p>
                    </div>
                  ) : null}
                </motion.div>
              );
            })}
          </div>

          {/* Current answer dock */}
          <div className="border-t border-border p-5 sm:p-6">
            {currentStep === "username" ? (
              <div className="space-y-2">
                <Label htmlFor="vibe-username">{copy.vibeCard.usernameLabel}</Label>
                <Input
                  id="vibe-username"
                  value={form.username}
                  onChange={(e) => patch({ username: e.target.value.toLowerCase() })}
                  placeholder="quiet_himal"
                  autoComplete="off"
                  autoFocus
                />
                <p className="text-caption text-muted-foreground">{copy.vibeCard.usernameHelp}</p>
                {usernameAvailable === false ? (
                  <p className="text-caption text-destructive">{copy.vibeCard.usernameTaken}</p>
                ) : usernameAvailable ? (
                  <p className="text-caption text-success">Available</p>
                ) : null}
              </div>
            ) : null}

            {currentStep === "nickname" ? (
              <Input value={form.nickname ?? ""} maxLength={vibeConfig.limits.nickname} onChange={(e) => patch({ nickname: e.target.value })} placeholder="Alex" autoFocus />
            ) : null}

            {currentStep === "ageRange" ? (
              <div className="flex flex-wrap gap-2">
                {vibeConfig.ageRanges.map((range) => (
                  <button key={range} type="button" aria-pressed={form.ageRange === range} onClick={() => patch({ ageRange: range })} className={chipClass(form.ageRange === range)}>
                    {range}
                  </button>
                ))}
              </div>
            ) : null}

            {currentStep === "area" ? (
              <select
                value={form.area ?? ""}
                aria-label={copy.vibeCard.area}
                onChange={(e) => patch({ area: e.target.value || undefined })}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">—</option>
                {areas.map((a) => (
                  <option key={a.id} value={a.id}>{a.label}</option>
                ))}
              </select>
            ) : null}

            {currentStep === "favoriteSong" ? (
              <Input value={form.favoriteSong ?? ""} maxLength={vibeConfig.limits.favoriteSong} onChange={(e) => patch({ favoriteSong: e.target.value })} placeholder="A song you keep returning to" autoFocus />
            ) : null}

            {currentStep === "greenFlag" ? (
              <Input value={form.greenFlag ?? ""} maxLength={vibeConfig.limits.greenFlag} onChange={(e) => patch({ greenFlag: e.target.value })} placeholder="Texts back with kindness" autoFocus />
            ) : null}

            {currentStep === "prompt" ? (
              <div className="flex flex-wrap gap-2">
                {vibeConfig.prompts.map((prompt) => (
                  <button key={prompt.id} type="button" aria-pressed={form.promptId === prompt.id} onClick={() => patch({ promptId: prompt.id })} className={chipClass(form.promptId === prompt.id)}>
                    {prompt.text}
                  </button>
                ))}
              </div>
            ) : null}

            {currentStep === "promptAnswer" ? (
              <Textarea value={form.promptAnswer ?? ""} maxLength={vibeConfig.limits.promptAnswer} onChange={(e) => patch({ promptAnswer: e.target.value })} placeholder={copy.vibeCard.promptAnswer} rows={3} autoFocus />
            ) : null}

            {currentStep === "lookingFor" ? (
              <div className="flex flex-wrap gap-2">
                {vibeConfig.lookingForOptions.map((option) => (
                  <button key={option.id} type="button" aria-pressed={form.lookingFor === option.id} onClick={() => patch({ lookingFor: option.id })} className={chipClass(form.lookingFor === option.id)}>
                    {option.label}
                  </button>
                ))}
              </div>
            ) : null}

            {currentStep === "interests" ? (
              <div className="space-y-2">
                <p className="text-caption text-muted-foreground">
                  {copy.vibeCard.interestsHelp} ({form.interests.length}/{vibeConfig.maxInterests})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {allInterests.map((interest) => (
                    <button key={interest.id} type="button" aria-pressed={form.interests.includes(interest.id)} onClick={() => toggleInterest(interest.id)} className={chipClass(form.interests.includes(interest.id))}>
                      {interest.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {currentStep === "photo" ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <label
                    htmlFor="vibe-photo-camera"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-small font-medium text-primary-foreground transition-opacity hover:opacity-90"
                  >
                    {uploading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Camera className="size-4" aria-hidden />}
                    {C.takePhoto}
                    <input id="vibe-photo-camera" type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => void onPhoto(e)} />
                  </label>
                  <label
                    htmlFor="vibe-photo"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-border px-4 py-2.5 text-small font-medium transition-colors hover:border-primary/40"
                  >
                    <ImagePlus className="size-4" aria-hidden />
                    {C.choosePhoto}
                    <input id="vibe-photo" type="file" accept="image/*" className="sr-only" onChange={(e) => void onPhoto(e)} />
                  </label>
                  {form.photoUrl ? (
                    <Button type="button" variant="ghost" size="sm" className="rounded-md text-muted-foreground" onClick={() => patch({ photoUrl: undefined })}>
                      <X className="size-4" aria-hidden />
                      {C.removePhoto}
                    </Button>
                  ) : null}
                </div>
                {form.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={form.photoUrl} alt="Your Vibe Card photo" className="h-40 w-40 rounded-lg border border-border object-cover" />
                ) : null}
                <div className="flex flex-wrap gap-2" aria-label={copy.vibeCard.photoMode}>
                  {vibeConfig.photoModes.map((mode) => (
                    <button key={mode} type="button" aria-pressed={form.photoMode === mode} onClick={() => patch({ photoMode: mode })} className={chipClass(form.photoMode === mode)}>
                      {copy.vibeCard.photoModes[mode]}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {currentStep === "visibility" ? (
              <div className="space-y-4">
                <div className="grid gap-2 sm:grid-cols-2">
                  {vibeConfig.fieldKeys.map((field) => (
                    <div key={field} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-muted px-3 py-2">
                      <span className="text-small text-foreground">{fieldLabels[field]}</span>
                      <FieldSwitch field={field} value={fv} onChange={setFv} />
                    </div>
                  ))}
                </div>
                <label className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted px-4 py-3">
                  <span>
                    <span className="block text-small font-medium text-foreground">{copy.vibeCard.anonymousLabel}</span>
                    <span className="block text-caption text-muted-foreground">{copy.vibeCard.anonymousHelp}</span>
                  </span>
                  <Switch checked={Boolean(form.isAnonymous)} onCheckedChange={(v) => patch({ isAnonymous: v })} aria-label={copy.vibeCard.anonymousLabel} />
                </label>
                <div className="flex flex-wrap gap-2" aria-label="Card visibility">
                  {(["public", "private"] as const).map((v) => (
                    <button key={v} type="button" aria-pressed={form.visibility === v} onClick={() => patch({ visibility: v })} className={chipClass(form.visibility === v)}>
                      {v === "public" ? "Public" : "Private"}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {currentStep === "ask" ? (
              <div className="space-y-3">
                <label className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted px-4 py-3">
                  <span className="text-small font-medium text-foreground">{copy.vibeCard.allowQuestions}</span>
                  <Switch checked={allowQuestions} onCheckedChange={setAllowQuestions} aria-label={copy.vibeCard.allowQuestions} />
                </label>
                <label className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted px-4 py-3">
                  <span className="text-small font-medium text-foreground">{copy.vibeCard.requireLogin}</span>
                  <Switch checked={requireLogin} onCheckedChange={setRequireLogin} disabled={!allowQuestions} aria-label={copy.vibeCard.requireLogin} />
                </label>
              </div>
            ) : null}

            {currentStep === "review" ? (
              <div className="space-y-2">
                {stepIds.slice(0, -1).map((id, index) => {
                  const answer = answerFor(id);
                  return (
                    <div key={id} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted px-3 py-2">
                      <p className="min-w-0 text-small text-foreground">
                        <span className="text-muted-foreground">{C.questions[id].q} </span>
                        <span className="font-medium">{answer || "—"}</span>
                      </p>
                      <button type="button" onClick={() => jumpTo(index)} className="shrink-0 text-caption font-medium text-primary hover:underline">
                        {C.edit}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : null}

            {/* Dock controls */}
            <div className="mt-5 flex items-center justify-between gap-2 border-t border-border pt-4">
              <Button type="button" variant="ghost" className="rounded-md" onClick={goBack} disabled={stepIndex === 0}>
                {C.back}
              </Button>
              <div className="flex gap-2">
                {optionalSteps.has(currentStep) && !isLast ? (
                  <Button type="button" variant="ghost" className="rounded-md text-muted-foreground" onClick={goNext}>
                    {C.skip}
                  </Button>
                ) : null}
                {isLast ? (
                  <Button type="button" size="lg" className="rounded-md px-6" onClick={() => void save()} disabled={saving || !canContinue()}>
                    {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />}
                    {saving ? copy.vibeCard.saving : C.submitForReview}
                  </Button>
                ) : (
                  <Button type="button" size="lg" className="rounded-md px-6" onClick={goNext} disabled={!canContinue()}>
                    {C.next}
                  </Button>
                )}
              </div>
            </div>
            {saving ? <span className="sr-only" role="status">{copy.vibeCard.saving}</span> : null}
          </div>
        </section>

        <div className="lg:sticky lg:top-24">
          <p className="mb-3 px-1 eyebrow-label text-muted-foreground">
            {copy.wishForm.previewLabel}
          </p>
          <VibeCard card={preview} size="md" />
          {form.username.trim() ? (
            <div className="mt-4">
              <SharePosterButton
                headline={`@${form.username.trim().toLowerCase()}`}
                subline="Send me an anonymous message — no name needed."
                path={`/u/${form.username.trim().toLowerCase()}`}
                filename="vibe-card-poster.png"
                label="Save share poster"
              />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
