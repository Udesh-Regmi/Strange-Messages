import { SiteFooter } from "@/components/site/SiteFooter";
import { copy } from "@/config/copy";
import { cn } from "@/lib/utils";

/**
 * One shared shell for app routes: Navbar lives in the root layout,
 * this provides the page column and footer. No gradients or glass.
 */
export function AppShell({
  children,
  showFooter = true,
  className,
}: {
  children: React.ReactNode;
  showFooter?: boolean;
  className?: string;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        {copy.common.skipToContent}
      </a>
      <main id="main-content" tabIndex={-1} className={cn("flex-1 outline-none", className)}>
        {children}
      </main>
      {showFooter ? <SiteFooter /> : null}
    </div>
  );
}
