"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { copy } from "@/config/copy";
import { reportReasons } from "@/config/safety";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export type AdminReport = {
  id: string;
  targetType: string;
  targetId: string;
  reason: string;
  note: string;
  status: string;
  createdAt: string;
};

const reasonLabels = new Map<string, string>(reportReasons.map((r) => [r.id, r.label]));

export function AdminReportsClient({ reports }: { reports: AdminReport[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const act = async (report: AdminReport, body: Record<string, string>, key: string) => {
    setPendingId(`${report.id}:${key}`);
    try {
      const response = await fetch(`/api/admin/reports/${report.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok) throw new Error("failed");
      router.refresh();
    } catch {
      toast({ title: copy.adminReports.failed, variant: "destructive" });
    } finally {
      setPendingId(null);
    }
  };

  if (reports.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-card px-6 py-12 text-center text-small text-muted-foreground">
        {copy.adminReports.empty}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {reports.map((report) => (
        <article
          key={report.id}
          className="rounded-lg border border-border bg-card p-5 shadow-card"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="soft">{report.targetType}</Badge>
            <span className="text-small font-medium text-foreground">
              {reasonLabels.get(report.reason) ?? report.reason}
            </span>
            <Badge variant="outline" className={cn(report.status === "open" && "border-primary/40 text-primary")}>
              {report.status}
            </Badge>
            <span className="ml-auto text-caption text-muted-foreground">
              {new Date(report.createdAt).toLocaleString()}
            </span>
          </div>

          <p className="mt-2 break-all text-caption text-muted-foreground">{report.targetId}</p>
          {report.note ? (
            <p className="mt-2 whitespace-pre-wrap text-small leading-6 text-foreground">
              {report.note}
            </p>
          ) : null}

          <div className="mt-4 flex flex-wrap gap-2">
            <SmallButton
              label={copy.adminReports.markReviewed}
              loading={pendingId === `${report.id}:reviewed`}
              onClick={() => act(report, { status: "reviewed" }, "reviewed")}
            />
            <SmallButton
              label={copy.adminReports.actioned}
              loading={pendingId === `${report.id}:actioned`}
              onClick={() => act(report, { status: "actioned" }, "actioned")}
            />
            <SmallButton
              label={copy.adminReports.dismiss}
              loading={pendingId === `${report.id}:dismissed`}
              onClick={() => act(report, { status: "dismissed" }, "dismissed")}
            />
            <SmallButton
              label={copy.adminReports.hide}
              loading={pendingId === `${report.id}:hide`}
              onClick={() => act(report, { action: "hide", status: "actioned" }, "hide")}
            />
            <SmallButton
              label={copy.adminReports.restore}
              loading={pendingId === `${report.id}:restore`}
              onClick={() => act(report, { action: "restore" }, "restore")}
            />
            {report.targetType === "user" ? (
              <>
                <SmallButton
                  label={copy.adminReports.ban}
                  destructive
                  loading={pendingId === `${report.id}:ban`}
                  onClick={() => act(report, { action: "ban" }, "ban")}
                />
                <SmallButton
                  label={copy.adminReports.unban}
                  loading={pendingId === `${report.id}:unban`}
                  onClick={() => act(report, { action: "unban" }, "unban")}
                />
              </>
            ) : null}
          </div>
        </article>
      ))}
    </div>
  );
}

function SmallButton({
  label,
  onClick,
  loading,
  destructive = false,
}: {
  label: string;
  onClick: () => void;
  loading?: boolean;
  destructive?: boolean;
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant={destructive ? "destructive" : "outline"}
      className="rounded-md"
      onClick={onClick}
      disabled={loading}
    >
      {loading ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : null}
      {label}
    </Button>
  );
}
