import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/**
 * The one empty state. 17 pages hand-rolled this exact dashed card before;
 * use this instead so icon/title/body/CTA stay consistent everywhere.
 */
export function EmptyState({
  icon: Icon,
  title,
  body,
  children,
}: {
  icon?: LucideIcon;
  title: string;
  body?: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-surface-muted px-6 py-16 text-center">
      {Icon ? (
        <span className="mx-auto grid size-14 place-items-center rounded-lg bg-card text-primary">
          <Icon className="size-6" aria-hidden />
        </span>
      ) : null}
      <h2 className="mt-5 font-display text-h2 text-foreground">{title}</h2>
      {body ? (
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">{body}</p>
      ) : null}
      {children}
    </div>
  );
}
