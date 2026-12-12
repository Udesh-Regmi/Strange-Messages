import Link from "next/link";
import { MessageSquareHeart } from "lucide-react";

import { cn } from "@/lib/utils";
import { routes } from "@/config/site";
import { useSiteSettings } from "@/hooks/useSiteSettings";

type BrandMarkProps = {
  href?: string;
  compact?: boolean;
  className?: string;
};

export function BrandMark({
  href = routes.home,
  compact = false,
  className,
}: BrandMarkProps) {
  const { siteName } = useSiteSettings();
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 font-semibold tracking-tight",
        className
      )}
    >
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
        <MessageSquareHeart className="size-4.5" aria-hidden />
      </span>
      {!compact && (
        <span className="font-display text-lg text-foreground">
          {siteName}
        </span>
      )}
    </Link>
  );
}
