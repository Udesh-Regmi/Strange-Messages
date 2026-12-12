import Link from "next/link";
import { IdCard, Settings2, ShieldCheck } from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/badge";
import { copy } from "@/config/copy";
import { routes } from "@/config/site";
import { isCurrentUserAdmin } from "@/modules/safety/session";

export const metadata = {
  title: "Admin control",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const C = copy.adminHub;

export default async function AdminHubPage() {
  const admin = await isCurrentUserAdmin();
  if (!admin) {
    return (
      <AppShell>
        <div className="container-page flex min-h-[50vh] items-center justify-center py-16">
          <div className="max-w-md rounded-lg border border-border bg-card p-8 text-center shadow-card">
            <h1 className="font-display text-h2 text-foreground">{C.notAdminTitle}</h1>
            <p className="mt-2 text-small leading-6 text-muted-foreground">{C.notAdminBody}</p>
          </div>
        </div>
      </AppShell>
    );
  }

  const sections = [
    { href: "/admin/reports", title: C.reportsTitle, body: C.reportsBody, icon: ShieldCheck },
    { href: "/admin/vibe-cards", title: C.vibeTitle, body: C.vibeBody, icon: IdCard },
    { href: "/admin/site-settings", title: C.siteTitle, body: C.siteBody, icon: Settings2 },
  ];

  return (
    <AppShell>
      <main className="container-page py-10 sm:py-14">
        <Badge variant="brand" className="rounded-full px-3 py-1">
          Admin
        </Badge>
        <h1 className="mt-3 text-balance font-display text-h1 text-foreground">{C.title}</h1>
        <p className="mt-3 max-w-xl text-small leading-6 text-muted-foreground">{C.body}</p>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((section) => {
            const Icon = section.icon;
            return (
              <Link
                key={section.href}
                href={section.href}
                className="rounded-lg border border-border bg-card p-6 shadow-card transition-colors hover:border-primary/40"
              >
                <span className="grid size-11 place-items-center rounded-lg border border-border bg-surface-muted text-primary">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h2 className="mt-4 font-display text-h3 text-foreground">{section.title}</h2>
                <p className="mt-2 text-small leading-6 text-muted-foreground">{section.body}</p>
              </Link>
            );
          })}
        </div>

        <p className="mt-8 text-caption text-muted-foreground">
          <Link href={routes.home} className="link-draw text-primary">
            ← {copy.nav.home}
          </Link>
        </p>
      </main>
    </AppShell>
  );
}
