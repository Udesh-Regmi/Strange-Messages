import {
  Cake,
  GraduationCap,
  HandHeart,
  Heart,
  HeartHandshake,
  Leaf,
  Lightbulb,
  Sparkles,
  Sun,
  Sunrise,
  Flower2,
  type LucideIcon,
} from "lucide-react";
import * as z from "zod";

import { copy } from "@/config/copy";
import {
  normalizeOccasion,
  occasionLabels,
  type OccasionValue,
  wishStarters,
} from "@/config/celebrations";

/**
 * Wish wizard steps — the single place steps are defined.
 * Reorder or edit here: ids drive validation fields, titles come from copy.
 */
export const wishStepIds = ["occasion", "people", "message", "extras", "sharing", "review"] as const;
export type WishStepId = (typeof wishStepIds)[number];

export const wishSteps: readonly { id: WishStepId; title: string; description: string }[] = wishStepIds.map(
  (id) => ({
    id,
    title: copy.wishForm.wizard.steps[id].title,
    description: copy.wishForm.wizard.steps[id].description,
  }),
);

export const MAX_WISH_IMAGES = 5;
export const MAX_WISH_DESCRIPTION = 1000;

export function isValidAge(dateString: string): boolean {
  if (!dateString) return false;
  const birthDate = new Date(dateString);
  if (Number.isNaN(birthDate.getTime())) return false;
  const now = new Date();
  let age = now.getFullYear() - birthDate.getFullYear();
  const monthDiff = now.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birthDate.getDate())) {
    age -= 1;
  }
  return birthDate <= now && age >= 1 && age <= 100;
}

/** Per-step schemas: each step validates before Next is allowed. */
export const wishStepSchemas = {
  occasion: z.object({
    occassion: z.string().min(1, copy.wishForm.validation.occasionRequired),
  }),
  people: z.object({
    recipientName: z
      .string()
      .trim()
      .min(1, copy.wishForm.validation.recipientRequired)
      .max(50, copy.wishForm.validation.recipientMax),
    dateOfBirth: z.string().refine(isValidAge, copy.wishForm.validation.ageRange),
    relationship: z.string().min(1, copy.wishForm.validation.relationshipRequired),
  }),
  message: z.object({
    description: z
      .string()
      .min(10, copy.wishForm.validation.descriptionMin)
      .max(MAX_WISH_DESCRIPTION, copy.wishForm.validation.descriptionMax),
  }),
  extras: z.object({}),
  sharing: z.object({}),
  review: z.object({}),
} as const;

export const stepFields: Record<WishStepId, readonly string[]> = {
  occasion: ["occassion"],
  people: ["recipientName", "dateOfBirth", "relationship"],
  message: ["description"],
  extras: [],
  sharing: [],
  review: [],
};

/** Full form schema (all RHF-registered fields). */
export const wishSchema = z.object({
  recipientName: z
    .string()
    .trim()
    .min(1, copy.wishForm.validation.recipientRequired)
    .max(50, copy.wishForm.validation.recipientMax),
  dateOfBirth: z.string().refine(isValidAge, copy.wishForm.validation.ageRange),
  description: z
    .string()
    .min(10, copy.wishForm.validation.descriptionMin)
    .max(MAX_WISH_DESCRIPTION, copy.wishForm.validation.descriptionMax),
  relationship: z.string().min(1, copy.wishForm.validation.relationshipRequired),
  occassion: z.string().min(1, copy.wishForm.validation.occasionRequired),
});

export type WishFormValues = z.infer<typeof wishSchema>;

export const senderDisplayModes = ["named", "nickname", "secret"] as const;
export type SenderDisplayModeValue = (typeof senderDisplayModes)[number];

/** Occasion card icons (one map). */
export const occasionIcons: Record<OccasionValue, LucideIcon> = {
  birthday: Cake,
  anniversary: Heart,
  dashain: Sun,
  tihar: Lightbulb,
  holi: Sparkles,
  teej: Flower2,
  bhaiTika: HeartHandshake,
  nayaBarsa: Sunrise,
  graduation: GraduationCap,
  thankYou: HandHeart,
  apology: Leaf,
  justBecause: Sparkles,
};

export function occasionCardLabel(value: string): string {
  return occasionLabels[normalizeOccasion(value)];
}

const genericStarters = [
  "No reason. Just wanted you to know you matter to me.",
  "Saw something today that reminded me of you.",
  "Thinking of you, and grateful you are in my life.",
];

/** Three starters for the chosen occasion (relationship falls back to generic). */
export function getWishStarters(occasion: string | undefined, seed: number): string[] {
  const pool = [...(wishStarters[normalizeOccasion(occasion)] ?? []), ...genericStarters];
  const unique = [...new Set(pool)];
  const start = seed % unique.length;
  return [...unique.slice(start), ...unique.slice(0, start)].slice(0, 3);
}
