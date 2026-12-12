import {
  EyeOff,
  Gift,
  HeartHandshake,
  IdCard,
  MessagesSquare,
  MessageCircleQuestion,
  MapPin,
  type LucideIcon,
} from "lucide-react";

import { copy } from "@/config/copy";

/** Feature intro definitions — one place. Seen-flag key: `intro:<feature>`. */
export const introFeatureIds = [
  "shared-wishes",
  "threads",
  "nearby-chat",
  "connections",
  "vibe-card",
  "ask-anonymously",
  "wish-visibility",
] as const;
export type IntroFeatureId = (typeof introFeatureIds)[number];

export type IntroStep = { title: string; text: string; icon: LucideIcon };
export type IntroFeature = { id: IntroFeatureId; title: string; icon: LucideIcon; steps: IntroStep[] };

const featureCopy = copy.introsHelp.features;

export const introFeatures: Record<IntroFeatureId, IntroFeature> = {
  "shared-wishes": {
    id: "shared-wishes",
    title: featureCopy.sharedWishes.title,
    icon: Gift,
    steps: featureCopy.sharedWishes.steps.map((step, index) => ({
      ...step,
      icon: [Gift, HeartHandshake, EyeOff][index] ?? Gift,
    })),
  },
  threads: {
    id: "threads",
    title: featureCopy.threads.title,
    icon: MessagesSquare,
    steps: featureCopy.threads.steps.map((step, index) => ({
      ...step,
      icon: [MessagesSquare, HeartHandshake, EyeOff][index] ?? MessagesSquare,
    })),
  },
  "nearby-chat": {
    id: "nearby-chat",
    title: featureCopy.nearbyChat.title,
    icon: MapPin,
    steps: featureCopy.nearbyChat.steps.map((step, index) => ({
      ...step,
      icon: [MapPin, EyeOff, HeartHandshake][index] ?? MapPin,
    })),
  },
  connections: {
    id: "connections",
    title: featureCopy.connections.title,
    icon: HeartHandshake,
    steps: featureCopy.connections.steps.map((step, index) => ({
      ...step,
      icon: [HeartHandshake, MessagesSquare, EyeOff][index] ?? HeartHandshake,
    })),
  },
  "vibe-card": {
    id: "vibe-card",
    title: featureCopy.vibeCard.title,
    icon: IdCard,
    steps: featureCopy.vibeCard.steps.map((step, index) => ({
      ...step,
      icon: [IdCard, EyeOff, MessageCircleQuestion][index] ?? IdCard,
    })),
  },
  "ask-anonymously": {
    id: "ask-anonymously",
    title: featureCopy.askAnonymously.title,
    icon: MessageCircleQuestion,
    steps: featureCopy.askAnonymously.steps.map((step, index) => ({
      ...step,
      icon: [MessageCircleQuestion, HeartHandshake, EyeOff][index] ?? MessageCircleQuestion,
    })),
  },
  "wish-visibility": {
    id: "wish-visibility",
    title: featureCopy.wishVisibility.title,
    icon: EyeOff,
    steps: featureCopy.wishVisibility.steps.map((step, index) => ({
      ...step,
      icon: [EyeOff, Gift, HeartHandshake][index] ?? EyeOff,
    })),
  },
};

export function introSeenKey(feature: IntroFeatureId): string {
  return `intro:${feature}`;
}
