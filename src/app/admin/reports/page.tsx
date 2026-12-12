import type { Metadata } from "next";

import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/badge";
import { copy } from "@/config/copy";
import { getReportCounts, listReports } from "@/modules/safety/report.service";
import { isCurrentUserAdmin } from "@/modules/safety/session";
import { AdminReportsClient } from "./AdminReportsClient";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({ page: "adminReports", path: "/admin/reports" });

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const admin = await isCurrentUserAdmin();

  if (!admin) {
    return (
      <AppShell>
        <div className="container-page flex min-h-[50vh] items-center justify-center py-16">
          <div className="max-w-md rounded-lg border border-border bg-card p-8 text-center shadow-card">
            <h1 className="font-display text-h2 text-foreground">
              {copy.adminReports.notAvailableTitle}
            </h1>
            <p className="mt-2 text-small leading-6 text-muted-foreground">
              {copy.adminReports.notAvailableBody}
            </p>
          </div>
        </div>
      </AppShell>
    );
  }

  const [reports, counts] = await Promise.all([listReports(), getReportCounts()]);
  const countItems = [
    ["Total", counts.total],
    ["Open", counts.open],
    ["Reviewed", counts.reviewed],
    ["Actioned", counts.actioned],
    ["Dismissed", counts.dismissed],
  ] as const;

  return (
    <AppShell>
      <div className="container-page py-10 sm:py-14">
        <div className="space-y-3">
          <h1 className="font-display text-h1 text-foreground">{copy.adminReports.title}</h1>
          <div className="flex flex-wrap gap-2">
            {countItems.map(([label, value]) => (
              <Badge key={label} variant="soft" className="rounded-full px-3 py-1">
                {label}: {value}
              </Badge>
            ))}
          </div>
        </div>

        <div className="mt-8">
          <AdminReportsClient reports={reports} />
        </div>
      </div>
    </AppShell>
  );
}
