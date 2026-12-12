"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { format } from "date-fns";
import QRCode from "qrcode";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Copy,
  Heart,
  ImagePlus,
  Info,
  Loader2,
  MessageCircle,
  Play,
  Shuffle,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";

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
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Switch } from "@/components/ui/switch";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CelebrationPlayer } from "@/components/celebration/CelebrationPlayer";
import { AutoFeatureIntro } from "@/components/intro/FeatureIntro";
import { VisibilitySelector } from "@/components/wishes/VisibilitySelector";
import {
  occasionLabels,
  occasionValues,
  relationshipLabels,
  relationshipValues,
  normalizeOccasion,
  wishFeatures,
} from "@/config/celebrations";
import { copy, emotionalTouches } from "@/config/copy";
import {
  getWishStarters,
  occasionIcons,
  senderDisplayModes,
  stepFields,
  wishSchema,
  wishStepIds,
  wishSteps,
  MAX_WISH_DESCRIPTION,
  MAX_WISH_IMAGES,
  type SenderDisplayModeValue,
  type WishFormValues,
  type WishStepId,
} from "@/config/wishSteps";
import { routes } from "@/config/site";
import { apiRoutes } from "@/config/routes";
import { useToast } from "@/hooks/use-toast";
import { useUploadThing } from "@/lib/uploadthing";
import { getCelebrationPreset } from "@/lib/celebration";
import { getOccasion as getOccasionTheme, getWishTheme } from "@/lib/wish";
import { motionTokens } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { WishVisibility } from "@/types/wish";

const DRAFT_KEY = "wish-draft:v1";
const W = copy.wishForm.wizard;

type PickedImage = { file: File; url: string };

type ExtrasState = {
  visibility: WishVisibility;
  showRelationOnLink: boolean;
  includeOccasionInPublic: boolean;
  includePhotoInPublic: boolean;
  senderDisplayMode: SenderDisplayModeValue;
  songNote: string;
  scheduledFor: string;
  tone: string;
};

const defaultExtras: ExtrasState = {
  visibility: "unlisted",
  showRelationOnLink: true,
  includeOccasionInPublic: true,
  includePhotoInPublic: false,
  senderDisplayMode: "named",
  songNote: "",
  scheduledFor: "",
  tone: W.tones[0],
};

const defaultValues: WishFormValues = {
  recipientName: "",
  dateOfBirth: "",
  description: "",
  relationship: "",
  occassion: "birthday",
};

const stepVariants: Variants = {
  enter: (direction: number) => ({ opacity: 0, x: direction * motionTokens.distance.lg }),
  center: {
    opacity: 1,
    x: 0,
    transition: { duration: motionTokens.duration.base, ease: [...motionTokens.ease.out] },
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: -direction * motionTokens.distance.lg,
    transition: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.out] },
  }),
};

function LivePreview({
  values,
  coverUrl,
}: {
  values: Partial<WishFormValues>;
  coverUrl?: string;
}) {
  const theme = getWishTheme(values.relationship);
  const occasion = getOccasionTheme(values.occassion);
  return (
    <div className="relative overflow-hidden rounded-lg border border-border bg-card shadow-card">
      <div className="relative h-56 bg-surface-muted">
        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={coverUrl} alt="Wish preview" className="size-full object-cover" />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-muted-foreground">
            <Sparkles className="size-10" aria-hidden />
          </div>
        )}
        <div className="absolute bottom-4 left-4 right-4">
          <p className="eyebrow-label text-muted-foreground">A wish for</p>
          <p className="mt-1 font-display text-h2 text-foreground">
            {values.recipientName || copy.wishForm.fields.previewFallbackName}
          </p>
        </div>
        <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-background px-2.5 py-1 text-[11px] font-semibold text-foreground shadow-card">
            {occasion.label}
          </span>
          <span className="rounded-full bg-foreground px-2.5 py-1 text-[11px] font-medium text-background">
            {theme.label}
          </span>
        </div>
      </div>
      <div className="p-6">
        <p className="min-h-20 whitespace-pre-wrap text-sm leading-7 text-foreground/80">
          {values.description || copy.wishForm.fields.previewFallbackBody}
        </p>
      </div>
    </div>
  );
}

export function WishWizard() {
  const { toast } = useToast();
  const { data: session, status } = useSession();
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [maxVisited, setMaxVisited] = useState(0);
  const [images, setImages] = useState<PickedImage[]>([]);
  const [extras, setExtras] = useState<ExtrasState>(defaultExtras);
  const [isLoading, setIsLoading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadedUrls, setUploadedUrls] = useState<string[] | null>(null);
  const [startersOpen, setStartersOpen] = useState(false);
  const [startersSeed, setStartersSeed] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [createdWishId, setCreatedWishId] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [draftPromptOpen, setDraftPromptOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const leaveBypass = useRef(false);
  const objectUrls = useRef<string[]>([]);
  const pendingDraft = useRef<{ values: WishFormValues; extras: ExtrasState } | null>(null);
  const { startUpload } = useUploadThing("wishImageUploader");

  const form = useForm<WishFormValues>({
    resolver: zodResolver(wishSchema),
    defaultValues,
    mode: "onChange",
  });
  const watched = useWatch({ control: form.control });
  const currentStep: WishStepId = wishStepIds[stepIndex];
  const isLast = stepIndex === wishStepIds.length - 1;

  const starters = useMemo(
    () => getWishStarters(watched.occassion, startersSeed),
    [watched.occassion, startersSeed],
  );
  const previewPreset = useMemo(
    () =>
      getCelebrationPreset({
        occasion: watched.occassion,
        relationship: watched.relationship,
      }),
    [watched.occassion, watched.relationship],
  );
  const scheduledDate = extras.scheduledFor ? new Date(extras.scheduledFor) : undefined;

  // --- Draft autosave / restore -------------------------------------------
  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(DRAFT_KEY);
    } catch {
      raw = null;
    }
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as { values: WishFormValues; extras: ExtrasState };
      const hasContent =
        parsed.values?.recipientName?.trim() || parsed.values?.description?.trim();
      if (hasContent) {
        pendingDraft.current = parsed;
        setDraftPromptOpen(true);
      }
    } catch {
      // Corrupt draft: ignore it.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (createdWishId) return;
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ values: watched, extras }));
      } catch {
        // Storage full/blocked: draft simply isn't autosaved.
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [watched, extras, createdWishId]);

  const hasUnsaved = Boolean(
    watched.recipientName?.trim() || watched.description?.trim() || images.length > 0,
  );
  useEffect(() => {
    if (!hasUnsaved || createdWishId) return;
    const guard = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [hasUnsaved, createdWishId]);

  // Unsaved-changes guard for in-app back navigation.
  const hasUnsavedRef = useRef(hasUnsaved);
  hasUnsavedRef.current = hasUnsaved;
  useEffect(() => {
    window.history.pushState({ wishGuard: true }, "");
    const onPop = () => {
      if (leaveBypass.current) return;
      if (hasUnsavedRef.current && !createdWishId) {
        window.history.pushState({ wishGuard: true }, "");
        setLeaveOpen(true);
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [createdWishId]);

  useEffect(() => {
    return () => {
      objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrls.current = [];
    };
  }, []);

  useEffect(() => {
    if (!createdWishId) return;
    let cancelled = false;
    const url = `${window.location.origin}${routes.wishLink(createdWishId)}`;
    QRCode.toDataURL(url, { width: 240, margin: 1 })
      .then((data) => {
        if (!cancelled) setQrDataUrl(data);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [createdWishId]);

  function applyDraft() {
    const draft = pendingDraft.current;
    if (draft) {
      form.reset({ ...defaultValues, ...draft.values });
      setExtras({ ...defaultExtras, ...draft.extras });
    }
    pendingDraft.current = null;
    setDraftPromptOpen(false);
  }

  function discardDraft() {
    pendingDraft.current = null;
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
    }
    setDraftPromptOpen(false);
  }

  // --- Images ---------------------------------------------------------------
  function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;
    if (files.length + images.length > MAX_WISH_IMAGES) {
      toast({
        title: copy.wishForm.fields.tooManyPhotosTitle,
        description: copy.wishForm.fields.tooManyPhotosBody,
        variant: "destructive",
      });
      return;
    }
    const picked = files.map((file) => {
      const url = URL.createObjectURL(file);
      objectUrls.current.push(url);
      return { file, url };
    });
    setImages((current) => [...current, ...picked]);
    setUploadedUrls(null);
    setUploadError(null);
  }

  function removeImage(index: number) {
    setImages((current) => {
      const target = current[index];
      if (target) {
        URL.revokeObjectURL(target.url);
        objectUrls.current = objectUrls.current.filter((url) => url !== target.url);
      }
      return current.filter((_, i) => i !== index);
    });
    setUploadedUrls(null);
  }

  async function uploadImages(): Promise<string[]> {
    if (uploadedUrls && uploadedUrls.length === images.length) return uploadedUrls;
    if (images.length === 0) return [];
    const response = await startUpload(images.map((image) => image.file)).catch((error: unknown) => {
      throw new Error(error instanceof Error && error.message ? error.message : copy.wishForm.uploadFailed);
    });
    if (!response) throw new Error(copy.wishForm.uploadFailed);
    const urls = response.map((file) => file.url);
    setUploadedUrls(urls);
    setUploadError(null);
    return urls;
  }

  async function retryUpload() {
    try {
      setUploadError(null);
      await uploadImages();
      toast({ title: copy.wishForm.fields.addPhotos, description: "Photos uploaded. You can send when ready." });
    } catch (error) {
      setUploadError(error instanceof Error && error.message ? error.message : copy.wishForm.uploadFailed);
    }
  }

  // --- Navigation -----------------------------------------------------------
  async function goNext() {
    const fields = stepFields[currentStep];
    if (fields.length > 0) {
      const ok = await form.trigger(fields as (keyof WishFormValues)[]);
      if (!ok) return;
    }
    if (isLast) return;
    setDirection(1);
    setStepIndex((index) => Math.min(index + 1, wishStepIds.length - 1));
    setMaxVisited((max) => Math.max(max, stepIndex + 1));
  }

  function goBack() {
    setDirection(-1);
    setStepIndex((index) => Math.max(index - 1, 0));
  }

  function jumpTo(index: number) {
    setDirection(index > stepIndex ? 1 : -1);
    setStepIndex(index);
  }

  function onFormKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key !== "Enter") return;
    const target = event.target as HTMLElement;
    if (target.tagName === "TEXTAREA" || target.tagName === "BUTTON") return;
    event.preventDefault();
    if (!isLast) void goNext();
  }

  // --- Submit ---------------------------------------------------------------
  async function onSubmit(data: WishFormValues) {
    if (!session?.user || isLoading) return;
    setSubmitError(null);
    try {
      setIsLoading(true);
      let imageUrls: string[] = [];
      try {
        imageUrls = await uploadImages();
      } catch (error) {
        const message = error instanceof Error && error.message ? error.message : copy.wishForm.uploadFailed;
        setUploadError(message);
        toast({ title: copy.wishForm.uploadFailed, description: message, variant: "destructive" });
        jumpTo(wishStepIds.indexOf("extras"));
        return;
      }
      const response = await axios.post(apiRoutes.wish, {
        ...data,
        imageUrls,
        createdBy: session.user.username,
        visibility: extras.visibility,
        scheduledFor: extras.scheduledFor || undefined,
        showRelationOnLink: extras.showRelationOnLink,
        includeOccasionInPublic: extras.includeOccasionInPublic,
        includePhotoInPublic: extras.includePhotoInPublic,
        senderDisplayMode: extras.senderDisplayMode,
        songNote: extras.songNote.trim() || undefined,
      });
      try {
        window.localStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignore
      }
      setCreatedWishId(response.data.wishId as string);
      toast({ title: copy.wishForm.createdTitle, description: copy.wishForm.createdBody });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Something went wrong.";
      setSubmitError(message);
      toast({ title: copy.wishForm.failedTitle, description: message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  }

  async function copyCreatedLink() {
    if (!createdWishId) return;
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}${routes.wishLink(createdWishId)}`,
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  function resetWizard() {
    form.reset(defaultValues);
    setImages([]);
    setUploadedUrls(null);
    setExtras(defaultExtras);
    setCreatedWishId(null);
    setStepIndex(0);
    setMaxVisited(0);
    setSubmitError(null);
    setUploadError(null);
  }

  // --- Gates ----------------------------------------------------------------
  if (status === "loading") {
    return (
      <div className="container-page py-16" role="status" aria-label="Loading">
        <div className="h-40 animate-pulse rounded-lg bg-surface-muted" />
      </div>
    );
  }

  if (!session?.user) {
    return (
      <div className="container-page flex min-h-[60vh] items-center justify-center py-16">
        <div className="max-w-md rounded-lg border border-border bg-card p-8 text-center shadow-card">
          <span className="mx-auto grid size-14 place-items-center rounded-lg bg-surface-muted text-primary">
            <Sparkles className="size-6" aria-hidden />
          </span>
          <h1 className="mt-5 font-display text-h2 text-foreground">{copy.wishForm.signInTitle}</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{copy.wishForm.signInBody}</p>
          <div className="mt-6 flex justify-center gap-2">
            <Button asChild className="rounded-md">
              <Link href={routes.signIn}>{copy.common.signIn}</Link>
            </Button>
            <Button asChild variant="outline" className="rounded-md">
              <Link href={routes.signUp}>{copy.common.signUp}</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const coverUrl = images[0]?.url;
  const heartEnabled = emotionalTouches.enabled && emotionalTouches.wishSentHeart;
  const progress = ((stepIndex + 1) / wishSteps.length) * 100;

  return (
    <div className="container-page pb-28 pt-10 sm:pt-14 lg:pb-14">
      <AutoFeatureIntro feature="wish-visibility" />
      <div className="space-y-3">
        <Badge variant="brand" className="rounded-full px-3 py-1">
          <Sparkles className="size-3" aria-hidden />
          {copy.wishForm.eyebrow}
        </Badge>
        <h1 className="text-balance font-display text-h1">{copy.wishForm.title}</h1>
        <p className="max-w-xl text-sm leading-6 text-muted-foreground">{copy.wishForm.body}</p>
      </div>

      {/* Progress rail */}
      <div className="mt-8" aria-label={W.stepOf(stepIndex + 1, wishSteps.length)}>
        <div className="h-1.5 overflow-hidden rounded-full bg-surface-strong">
          <motion.div
            className="h-full rounded-full bg-primary"
            animate={{ width: `${progress}%` }}
            transition={{ duration: motionTokens.duration.base, ease: [...motionTokens.ease.out] }}
          />
        </div>
        <ol className="mt-3 flex flex-wrap items-center gap-x-1 gap-y-2">
          {wishSteps.map((step, index) => (
            <li key={step.id} className="flex items-center">
              <button
                type="button"
                onClick={() => index <= maxVisited && jumpTo(index)}
                disabled={index > maxVisited}
                aria-current={index === stepIndex ? "step" : undefined}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
                  index === stepIndex
                    ? "bg-primary text-primary-foreground"
                    : index <= maxVisited
                      ? "text-foreground hover:bg-surface-muted"
                      : "text-muted-foreground",
                )}
              >
                <motion.span
                  animate={index === stepIndex ? { scale: [1, 1.35, 1] } : { scale: 1 }}
                  transition={{ duration: motionTokens.duration.base }}
                  className="grid size-4 place-items-center rounded-full bg-current/20 text-[10px]"
                  aria-hidden
                >
                  {index < stepIndex ? <Check className="size-3" /> : index + 1}
                </motion.span>
                {step.title}
              </button>
              {index < wishSteps.length - 1 ? (
                <span className="mx-0.5 h-px w-4 bg-border sm:w-6" aria-hidden />
              ) : null}
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="rounded-lg border border-border bg-card p-6 shadow-card sm:p-8">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} onKeyDown={onFormKeyDown} noValidate>
              <AnimatePresence mode="wait" custom={direction} initial={false}>
                <motion.section
                  key={currentStep}
                  custom={direction}
                  variants={stepVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  aria-label={wishSteps[stepIndex].title}
                >
                  <h2 className="font-display text-h2 text-foreground">{wishSteps[stepIndex].title}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{wishSteps[stepIndex].description}</p>

                  <div className="mt-6 space-y-6">
                    {currentStep === "occasion" ? (
                      <Controller
                        control={form.control}
                        name="occassion"
                        render={({ field }) => (
                          <div>
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" role="radiogroup" aria-label={copy.wishForm.fields.occasion}>
                              {occasionValues.map((value) => {
                                const Icon = occasionIcons[value];
                                const selected = field.value === value;
                                return (
                                  <button
                                    key={value}
                                    type="button"
                                    role="radio"
                                    aria-checked={selected}
                                    onClick={() => field.onChange(value)}
                                    className={cn(
                                      "relative rounded-lg border p-4 text-left transition-colors",
                                      selected
                                        ? "border-primary bg-primary/5 text-foreground"
                                        : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
                                    )}
                                  >
                                    {selected ? (
                                      <motion.span
                                        layoutId="occasion-highlight"
                                        className="absolute inset-0 rounded-lg ring-2 ring-primary ring-offset-2 ring-offset-card"
                                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                                        aria-hidden
                                      />
                                    ) : null}
                                    <Icon className="size-5" aria-hidden />
                                    <span className="mt-2 block text-sm font-medium">{occasionLabels[value]}</span>
                                  </button>
                                );
                              })}
                            </div>
                            <div className="mt-2">
                              <FormMessage>{form.formState.errors.occassion?.message}</FormMessage>
                            </div>
                          </div>
                        )}
                      />
                    ) : null}

                    {currentStep === "people" ? (
                      <>
                        <FormField
                          control={form.control}
                          name="recipientName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{copy.wishForm.fields.recipientName}</FormLabel>
                              <FormControl>
                                <Input placeholder={copy.wishForm.fields.recipientPlaceholder} autoComplete="off" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="dateOfBirth"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{copy.wishForm.fields.dateOfBirth}</FormLabel>
                              <FormControl>
                                <Input type="date" {...field} />
                              </FormControl>
                              <FormDescription>{copy.wishForm.fields.dateOfBirthHelp}</FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <Controller
                          control={form.control}
                          name="relationship"
                          render={({ field }) => (
                            <FormItem>
                              <div className="flex items-center gap-2">
                                <FormLabel>{copy.wishForm.fields.relationship}</FormLabel>
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <button type="button" className="text-muted-foreground hover:text-foreground" aria-label={W.relationshipInfo}>
                                        <Info className="size-3.5" aria-hidden />
                                      </button>
                                    </TooltipTrigger>
                                    <TooltipContent>{W.relationshipInfo}</TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {relationshipValues.map((value) => (
                                  <button
                                    key={value}
                                    type="button"
                                    aria-pressed={field.value === value}
                                    onClick={() => field.onChange(value)}
                                    className={cn(
                                      "rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground",
                                      field.value === value && "border-primary/50 bg-primary/10 text-primary",
                                    )}
                                  >
                                    {relationshipLabels[value]}
                                  </button>
                                ))}
                              </div>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <div className="space-y-3 rounded-lg border border-border p-4">
                          <p className="text-small font-medium text-foreground">{W.senderModeTitle}</p>
                          <RadioGroup
                            value={extras.senderDisplayMode}
                            onValueChange={(value) =>
                              setExtras((s) => ({ ...s, senderDisplayMode: value as SenderDisplayModeValue }))
                            }
                            className="grid gap-2"
                          >
                            {senderDisplayModes.map((id) => {
                              const mode = W.senderModes[id];
                              return (
                                <div
                                  key={id}
                                  className={cn(
                                    "flex items-start gap-3 rounded-lg border border-border bg-background p-3",
                                    extras.senderDisplayMode === id && "border-primary/50 bg-primary/5",
                                  )}
                                >
                                  <RadioGroupItem value={id} id={`sender-${id}`} className="mt-0.5" />
                                  <label htmlFor={`sender-${id}`} className="flex-1 cursor-pointer">
                                    <span className="block text-small font-medium text-foreground">{mode.label}</span>
                                    <span className="block text-caption text-muted-foreground">{mode.help}</span>
                                  </label>
                                  <Popover>
                                    <PopoverTrigger asChild>
                                      <button
                                        type="button"
                                        className="text-muted-foreground hover:text-foreground"
                                        aria-label={`About: ${mode.label}`}
                                      >
                                        <Info className="size-4" aria-hidden />
                                      </button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-64 text-small leading-6">
                                      {id === "named"
                                        ? "Your account username is shown on the link page, exactly as others know you."
                                        : id === "nickname"
                                          ? "Your profile display name is shown instead of your username."
                                          : "No name is shown — the wish simply says it was made by someone who cares. You can reveal your name later from your dashboard."}
                                    </PopoverContent>
                                  </Popover>
                                </div>
                              );
                            })}
                          </RadioGroup>
                        </div>
                      </>
                    ) : null}

                    {currentStep === "message" ? (
                      <>
                        <FormField
                          control={form.control}
                          name="description"
                          render={({ field }) => (
                            <FormItem>
                              <div className="flex items-center justify-between">
                                <FormLabel>{copy.wishForm.fields.description}</FormLabel>
                                <span
                                  className={cn(
                                    "text-xs",
                                    (watched.description?.length ?? 0) > MAX_WISH_DESCRIPTION - 100
                                      ? "text-destructive"
                                      : "text-muted-foreground",
                                  )}
                                >
                                  {watched.description?.length ?? 0}/{MAX_WISH_DESCRIPTION}
                                </span>
                              </div>
                              <FormControl>
                                <Textarea rows={6} placeholder={copy.wishForm.fields.descriptionPlaceholder} {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <div className="space-y-2">
                          <p className="text-xs font-medium text-muted-foreground">{W.toneLabel}</p>
                          <div className="flex flex-wrap gap-2">
                            {W.tones.map((tone) => (
                              <button
                                key={tone}
                                type="button"
                                aria-pressed={extras.tone === tone}
                                onClick={() => setExtras((s) => ({ ...s, tone }))}
                                className={cn(
                                  "rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground",
                                  extras.tone === tone && "border-primary/50 bg-primary/10 text-primary",
                                )}
                              >
                                {tone}
                              </button>
                            ))}
                          </div>
                        </div>
                        <Button type="button" variant="outline" className="rounded-md" onClick={() => setStartersOpen(true)}>
                          <Sparkles className="size-4" aria-hidden />
                          {copy.linkWish.needStart}
                        </Button>
                      </>
                    ) : null}

                    {currentStep === "extras" ? (
                      <>
                        <div className="space-y-3">
                          <Label>{copy.wishForm.sections.photos.title}</Label>
                          <label
                            htmlFor="wish-images"
                            className={cn(
                              "flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-border bg-surface-muted px-6 py-8 text-center transition-colors hover:border-primary/40",
                              images.length >= MAX_WISH_IMAGES && "pointer-events-none opacity-60",
                            )}
                          >
                            <span className="grid size-11 place-items-center rounded-lg bg-background text-primary shadow-card">
                              <UploadCloud className="size-5" aria-hidden />
                            </span>
                            <span className="mt-3 text-sm font-medium">{copy.wishForm.fields.addPhotos}</span>
                            <span className="mt-1 text-xs text-muted-foreground">
                              PNG, JPG or WebP · {images.length}/{MAX_WISH_IMAGES}
                            </span>
                            <input
                              id="wish-images"
                              type="file"
                              accept="image/*"
                              multiple
                              className="sr-only"
                              onChange={handleImageChange}
                              disabled={images.length >= MAX_WISH_IMAGES}
                            />
                          </label>
                          {uploadError ? (
                            <div className="flex items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3" role="alert">
                              <p className="text-small text-destructive">{uploadError}</p>
                              <Button type="button" size="sm" variant="outline" className="rounded-md" onClick={() => void retryUpload()}>
                                {W.uploadRetry}
                              </Button>
                            </div>
                          ) : null}
                          {images.length > 0 ? (
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                              {images.map((image, index) => (
                                <div key={image.url} className="group relative aspect-square overflow-hidden rounded-lg border border-border">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={image.url} alt={`Selected photo ${index + 1}`} className="size-full object-cover" />
                                  <button
                                    type="button"
                                    onClick={() => removeImage(index)}
                                    aria-label={`${copy.wishForm.fields.removePhoto} ${index + 1}`}
                                    className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-foreground text-background"
                                  >
                                    <X className="size-3.5" aria-hidden />
                                  </button>
                                </div>
                              ))}
                            </div>
                          ) : null}
                        </div>

                        {wishFeatures.songNote ? (
                          <div className="space-y-2">
                            <Label htmlFor="wish-song">{copy.linkWish.songNoteLabel} (optional)</Label>
                            <Input
                              id="wish-song"
                              value={extras.songNote}
                              onChange={(e) => setExtras((s) => ({ ...s, songNote: e.target.value }))}
                              placeholder="e.g. Kesariya — Arijit Singh"
                              maxLength={200}
                            />
                          </div>
                        ) : null}

                        <div className="space-y-2">
                          <Label>{copy.scheduled.formLabel}</Label>
                          <div className="flex flex-wrap items-center gap-3">
                            <Popover>
                              <PopoverTrigger asChild>
                                <Button type="button" variant="outline" className="rounded-md">
                                  <CalendarDays className="size-4" aria-hidden />
                                  {scheduledDate && !Number.isNaN(scheduledDate.getTime())
                                    ? format(scheduledDate, "d MMM yyyy")
                                    : W.schedulePick}
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                  mode="single"
                                  selected={scheduledDate}
                                  onSelect={(date) =>
                                    setExtras((s) => ({
                                      ...s,
                                      scheduledFor: date
                                        ? `${format(date, "yyyy-MM-dd")}T${s.scheduledFor.split("T")[1] ?? "10:00"}`
                                        : "",
                                    }))
                                  }
                                />
                              </PopoverContent>
                            </Popover>
                            <div className="flex items-center gap-2">
                              <Label htmlFor="wish-time">{W.scheduleTime}</Label>
                              <Input
                                id="wish-time"
                                type="time"
                                className="w-32"
                                value={extras.scheduledFor.split("T")[1]?.slice(0, 5) ?? ""}
                                onChange={(e) =>
                                  setExtras((s) => ({
                                    ...s,
                                    scheduledFor: e.target.value
                                      ? `${(s.scheduledFor.split("T")[0] || format(new Date(), "yyyy-MM-dd"))}T${e.target.value}`
                                      : "",
                                  }))
                                }
                              />
                            </div>
                          </div>
                          <p className="text-caption text-muted-foreground">{copy.scheduled.formHelp}</p>
                        </div>
                      </>
                    ) : null}

                    {currentStep === "sharing" ? (
                      <>
                        <VisibilitySelector
                          value={extras.visibility}
                          onChange={(visibility) => setExtras((s) => ({ ...s, visibility }))}
                        />
                        <div className="space-y-3 rounded-lg border border-border p-4">
                          <label className="flex items-center justify-between gap-3 text-small text-foreground">
                            <span>Show the relationship on the link page</span>
                            <Switch
                              checked={extras.showRelationOnLink}
                              onCheckedChange={(v) => setExtras((s) => ({ ...s, showRelationOnLink: v }))}
                              aria-label="Show the relationship on the link page"
                            />
                          </label>
                          <label className="flex items-center justify-between gap-3 text-small text-foreground">
                            <span>Show the occasion in the community feed</span>
                            <Switch
                              checked={extras.includeOccasionInPublic}
                              onCheckedChange={(v) => setExtras((s) => ({ ...s, includeOccasionInPublic: v }))}
                              aria-label="Show the occasion in the community feed"
                            />
                          </label>
                          <label className="flex items-center justify-between gap-3 text-small text-foreground">
                            <span>Share a photo in the community feed</span>
                            <Switch
                              checked={extras.includePhotoInPublic}
                              onCheckedChange={(v) => setExtras((s) => ({ ...s, includePhotoInPublic: v }))}
                              aria-label="Share a photo in the community feed"
                            />
                          </label>
                          <p className="text-caption text-muted-foreground">
                            Photos can identify someone, so they stay off in the feed unless you turn this on.
                          </p>
                        </div>
                        <Tabs defaultValue="link">
                          <TabsList>
                            <TabsTrigger value="link">{W.linkViewersTab}</TabsTrigger>
                            <TabsTrigger value="community">{W.communityTab}</TabsTrigger>
                          </TabsList>
                          <TabsContent value="link">
                            <LivePreview values={watched} coverUrl={coverUrl} />
                            <p className="mt-2 text-caption text-muted-foreground">{W.linkPreviewNote}</p>
                          </TabsContent>
                          <TabsContent value="community">
                            <div className="rounded-lg border border-border bg-card p-6 shadow-card">
                              {extras.includeOccasionInPublic ? (
                                <p className="eyebrow-label text-primary">
                                  {occasionLabels[normalizeOccasion(watched.occassion)]}
                                </p>
                              ) : null}
                              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-foreground/80">
                                {watched.description || copy.wishForm.fields.previewFallbackBody}
                              </p>
                              {extras.includePhotoInPublic && coverUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={coverUrl} alt="Community preview photo" className="mt-4 max-h-48 w-full rounded-lg object-cover" />
                              ) : null}
                            </div>
                            <p className="mt-2 text-caption text-muted-foreground">{W.communityPreviewNote}</p>
                          </TabsContent>
                        </Tabs>
                      </>
                    ) : null}

                    {currentStep === "review" ? (
                      <>
                        <Accordion type="single" collapsible defaultValue="occasion">
                          {wishSteps.slice(0, 5).map((step, index) => (
                            <AccordionItem key={step.id} value={step.id}>
                              <AccordionTrigger>{step.title}</AccordionTrigger>
                              <AccordionContent>
                                <div className="flex items-start justify-between gap-4">
                                  <p className="text-small leading-6 text-muted-foreground">
                                    {step.id === "occasion" && occasionLabels[normalizeOccasion(watched.occassion)]}
                                    {step.id === "people" &&
                                      `${watched.recipientName || "—"} · ${watched.relationship ? relationshipLabels[watched.relationship as keyof typeof relationshipLabels] : "—"}`}
                                    {step.id === "message" && (watched.description || "—")}
                                    {step.id === "extras" &&
                                      `${images.length} photo(s)${extras.songNote ? ` · Song: ${extras.songNote}` : ""}${extras.scheduledFor ? ` · Scheduled: ${extras.scheduledFor.replace("T", " ")}` : ""}`}
                                    {step.id === "sharing" &&
                                      copy.wishVisibility.options.find((o) => o.id === extras.visibility)?.label}
                                  </p>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="shrink-0 rounded-md"
                                    onClick={() => jumpTo(index)}
                                  >
                                    Edit
                                  </Button>
                                </div>
                              </AccordionContent>
                            </AccordionItem>
                          ))}
                        </Accordion>
                        {submitError ? (
                          <p className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-small text-destructive" role="alert">
                            {submitError}
                          </p>
                        ) : null}
                        <Button type="button" variant="outline" className="w-full rounded-md" onClick={() => setPreviewOpen(true)}>
                          <Play className="size-4" aria-hidden />
                          {W.previewCelebration}
                        </Button>
                      </>
                    ) : null}
                  </div>
                </motion.section>
              </AnimatePresence>

              {/* Desktop step controls */}
              <div className="mt-8 hidden items-center justify-between border-t border-border pt-6 lg:flex">
                <Button type="button" variant="outline" className="rounded-md" onClick={goBack} disabled={stepIndex === 0}>
                  {W.back}
                </Button>
                {isLast ? (
                  <Button type="submit" size="lg" disabled={isLoading} className="rounded-md px-6">
                    {isLoading ? (
                      <>
                        <Loader2 className="size-4 animate-spin" aria-hidden />
                        {W.sending}
                      </>
                    ) : (
                      <>
                        {W.sendWish}
                        <ArrowRight className="size-4" aria-hidden />
                      </>
                    )}
                  </Button>
                ) : (
                  <Button type="button" size="lg" className="rounded-md px-6" onClick={() => void goNext()}>
                    {W.next}
                    <ArrowRight className="size-4" aria-hidden />
                  </Button>
                )}
              </div>
            </form>
          </Form>

          {/* Mobile sticky bar */}
          <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-border bg-card/95 px-4 py-3 backdrop-blur lg:hidden">
            <Button type="button" variant="outline" className="rounded-md" onClick={goBack} disabled={stepIndex === 0}>
              {W.back}
            </Button>
            {isLast ? (
              <Button
                type="button"
                size="lg"
                disabled={isLoading}
                className="rounded-md px-6"
                onClick={() => void form.handleSubmit(onSubmit)()}
              >
                {isLoading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                {W.sendWish}
              </Button>
            ) : (
              <Button type="button" size="lg" className="rounded-md px-6" onClick={() => void goNext()}>
                {W.next}
                <ArrowRight className="size-4" aria-hidden />
              </Button>
            )}
          </div>
        </div>

        {/* Desktop live preview */}
        <aside className="hidden lg:block lg:sticky lg:top-24" aria-label={copy.wishForm.previewLabel}>
          <div className="mb-3 flex items-center justify-between px-1">
            <p className="eyebrow-label text-muted-foreground">{copy.wishForm.previewLabel}</p>
            <span className="text-xs text-muted-foreground">{copy.wishForm.previewHint}</span>
          </div>
          <LivePreview values={watched} coverUrl={coverUrl} />
        </aside>
      </div>

      {/* Starters sheet */}
      <ResponsiveDialog
        open={startersOpen}
        onOpenChange={setStartersOpen}
        title={W.needStartTitle}
        description={W.needStartBody}
        footer={
          <Button
            type="button"
            variant="outline"
            className="rounded-md"
            onClick={() => setStartersSeed((s) => s + 1)}
          >
            <Shuffle className="size-4" aria-hidden />
            {W.shuffleStarters}
          </Button>
        }
      >
        <div className="space-y-2">
          {starters.map((starter) => (
            <button
              key={starter}
              type="button"
              onClick={() => {
                form.setValue("description", starter, { shouldValidate: true });
                setStartersOpen(false);
              }}
              className="w-full rounded-lg border border-border bg-surface-muted px-4 py-3 text-left text-small leading-6 text-foreground/90 transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {starter}
              <span className="mt-1 block text-xs text-muted-foreground">{W.pickStarter}</span>
            </button>
          ))}
        </div>
      </ResponsiveDialog>

      {/* Celebration preview (real components, fullscreen dialog) */}
      <ResponsiveDialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        title={W.previewCelebration}
        contentClassName="max-h-[92dvh] overflow-y-auto sm:max-w-3xl"
      >
        <CelebrationPlayer
          preset={previewPreset}
          seed={watched.recipientName || "preview"}
          message={watched.description || copy.wishForm.fields.previewFallbackBody}
          requireTap={false}
        />
      </ResponsiveDialog>

      {/* Draft restore */}
      <ResponsiveDialog
        open={draftPromptOpen}
        onOpenChange={(open) => (open ? setDraftPromptOpen(true) : discardDraft())}
        title={W.draftTitle}
        description={W.draftBody}
        footer={
          <>
            <Button type="button" variant="outline" className="rounded-md" onClick={discardDraft}>
              {W.draftFresh}
            </Button>
            <Button type="button" className="rounded-md" onClick={applyDraft}>
              {W.draftContinue}
            </Button>
          </>
        }
      >
        <p className="text-small leading-6 text-muted-foreground">
          {pendingDraft.current?.values.recipientName
            ? `For ${pendingDraft.current.values.recipientName}`
            : "Your earlier wish is waiting."}
        </p>
      </ResponsiveDialog>

      {/* Unsaved leave guard */}
      <AlertDialog open={leaveOpen} onOpenChange={setLeaveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{W.unsavedTitle}</AlertDialogTitle>
            <AlertDialogDescription>{W.unsavedBody}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{W.unsavedStay}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                leaveBypass.current = true;
                setLeaveOpen(false);
                window.history.back();
              }}
            >
              {W.unsavedLeave}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Success */}
      <ResponsiveDialog
        open={createdWishId !== null}
        onOpenChange={(open) => {
          if (!open) resetWizard();
        }}
        title={
          <span className="inline-flex items-center gap-2">
            {W.successTitle}
            {heartEnabled ? (
              <Heart className="inline size-5 text-primary" aria-label={copy.wish.sentHeartLabel} />
            ) : null}
          </span>
        }
        description={W.successBody}
        footer={
          <>
            <Button type="button" variant="outline" className="rounded-md" onClick={resetWizard}>
              {W.createAnother}
            </Button>
            <Button asChild className="rounded-md">
              <Link href={createdWishId ? routes.wishLink(createdWishId) : routes.wishCreate}>
                {W.viewWish}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Button>
          </>
        }
      >
        {createdWishId ? (
          <div className="space-y-4">
            <CelebrationPlayer
              preset={previewPreset}
              seed={createdWishId}
              message={watched.description || copy.wishForm.fields.previewFallbackBody}
              requireTap={false}
            />
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="flex flex-1 items-center gap-2 rounded-lg border border-border bg-surface-muted px-3 py-2">
                <span className="flex-1 truncate text-small">
                  {typeof window !== "undefined"
                    ? `${window.location.origin}${routes.wishLink(createdWishId)}`
                    : routes.wishLink(createdWishId)}
                </span>
                <Button type="button" size="sm" variant="ghost" className="rounded-md" onClick={() => void copyCreatedLink()}>
                  {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                  {copied ? W.copied : W.copyLink}
                </Button>
              </div>
              <Button asChild variant="outline" className="rounded-md">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Open your wish: ${typeof window !== "undefined" ? window.location.origin : ""}${routes.wishLink(createdWishId)}`,
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageCircle className="size-4" aria-hidden />
                  {W.whatsapp}
                </a>
              </Button>
            </div>
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qrDataUrl} alt={copy.wishView.scanToOpen} className="mx-auto size-40 rounded-lg border border-border" />
            ) : null}
            <p className="text-center text-caption text-muted-foreground">{copy.wishView.scanToOpen}</p>
          </div>
        ) : null}
      </ResponsiveDialog>
    </div>
  );
}

export default WishWizard;
