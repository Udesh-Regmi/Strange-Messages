import Image from "next/image";
import {
  BadgeCheck,
  Cake,
  Flag,
  Heart,
  MapPin,
  MessageCircle,
  Music,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { areaById } from "@/config/areas";
import { interestById } from "@/config/interests";
import { vibeConfig } from "@/config/vibe";
import { cn } from "@/lib/utils";
import type { VibeCardView } from "@/lib/vibe";

type VibeCardProps = {
  card: VibeCardView;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const promptText = new Map<string, string>(vibeConfig.prompts.map((p) => [p.id, p.text]));
const lookingForLabel = new Map<string, string>(
  vibeConfig.lookingForOptions.map((o) => [o.id, o.label])
);

/**
 * The one Vibe Card renderer — reused on profiles, suggestions, requests,
 * chat headers and room member sheets. Fields arrive already gated by
 * toVibeCardView(); this component never decides visibility itself.
 */
export function VibeCard({ card, size = "md", className }: VibeCardProps) {
  const displayName = card.nickname || (card.hideUsername ? "Anonymous" : card.username);
  const areaLabel = card.area ? (areaById(card.area)?.label ?? card.area) : undefined;
  const prompt = card.promptId ? promptText.get(card.promptId) : undefined;
  const lookingFor = card.lookingFor ? lookingForLabel.get(card.lookingFor) : undefined;
  const isLg = size === "lg";
  const isSm = size === "sm";

  return (
    <div
      className={cn(
        "rounded-lg border border-border bg-card text-card-foreground shadow-card",
        isSm ? "p-3" : "p-5",
        className
      )}
    >
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "relative shrink-0 overflow-hidden rounded-full border border-border bg-surface-muted",
            isLg ? "size-16" : isSm ? "size-10" : "size-12"
          )}
        >
          {card.photoUrl ? (
            <Image
              src={card.photoUrl}
              alt={displayName}
              fill
              sizes="96px"
              className={cn(
                "object-cover",
                card.photoMode === "blurred" && "scale-110 blur-md"
              )}
            />
          ) : (
            <span className="grid size-full place-items-center font-display text-h3 text-muted-foreground">
              {displayName.charAt(0).toUpperCase()}
            </span>
          )}
        </span>
        <div className="min-w-0">
          <p className={cn("truncate font-display font-semibold text-foreground", isLg ? "text-h2" : "text-h3")}>
            {displayName}
          </p>
          {!card.hideUsername ? (
            <p className="truncate text-caption text-muted-foreground">@{card.username}</p>
          ) : null}
          {card.ageRange ? (
            <p className="mt-0.5 inline-flex items-center gap-1 text-caption text-muted-foreground">
              <Cake className="size-3.5" aria-hidden />
              {card.ageRange}
            </p>
          ) : null}
        </div>
      </div>

      <div className={cn("space-y-2.5", isSm ? "mt-3" : "mt-4")}>
        {areaLabel ? (
          <Row icon={MapPin} label={areaLabel} />
        ) : null}
        {card.favoriteSong ? (
          <Row icon={Music} label={card.favoriteSong} />
        ) : null}
        {!isSm && card.greenFlag ? (
          <Row icon={Flag} label={card.greenFlag} />
        ) : null}
        {!isSm && prompt && card.promptAnswer ? (
          <div className="flex gap-2.5">
            <MessageCircle className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <div>
              <p className="text-caption text-muted-foreground">{prompt}</p>
              <p className="text-small leading-6 text-foreground">{card.promptAnswer}</p>
            </div>
          </div>
        ) : null}
        {lookingFor ? (
          <p className="inline-flex items-center gap-1.5 text-small text-foreground">
            <Heart className="size-4 text-primary" aria-hidden />
            {lookingFor}
          </p>
        ) : null}
      </div>

      {card.interests.length > 0 ? (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {card.interests.map((id) => (
            <Badge key={id} variant="soft" className="rounded-full">
              <BadgeCheck className="size-3 text-primary" aria-hidden />
              {interestById(id)?.label ?? id}
            </Badge>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Row({
  icon: Icon,
  label,
}: {
  icon: typeof MapPin;
  label: string;
}) {
  return (
    <p className="flex items-center gap-2.5 text-small text-foreground">
      <Icon className="size-4 shrink-0 text-primary" aria-hidden />
      <span className="truncate">{label}</span>
    </p>
  );
}
