"use client";

import { useEffect, useState } from "react";
import { ImagePlus, Loader2, Save } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { copy } from "@/config/copy";
import { useToast } from "@/hooks/use-toast";
import { useUploadThing } from "@/lib/uploadthing";
import type { PublicSiteSettings } from "@/modules/site-settings/site-settings.service";

const C = copy.adminSiteSettings;

export function SiteSettingsForm() {
  const { toast } = useToast();
  const { startUpload } = useUploadThing("wishImageUploader");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingQr, setUploadingQr] = useState(false);
  const [form, setForm] = useState<PublicSiteSettings | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/admin/site-settings")
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        if (data?.settings) setForm(data.settings);
        else toast({ title: C.loadFailed, variant: "destructive" });
      })
      .catch(() => {
        if (!cancelled) toast({ title: C.loadFailed, variant: "destructive" });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onQrUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !form) return;
    setUploadingQr(true);
    try {
      const uploaded = await startUpload([file]);
      const url = uploaded?.[0]?.url;
      if (!url) throw new Error("upload failed");
      setForm({ ...form, support: { ...form.support, qrImageUrl: url } });
    } catch (error) {
      toast({
        title: C.saveFailed,
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
    } finally {
      setUploadingQr(false);
    }
  }

  async function save() {
    if (!form || saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/site-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteName: form.siteName,
          supportName: form.support.name,
          supportId: form.support.id,
          supportQrImageUrl: form.support.qrImageUrl || "",
          supportNote: form.support.note || "",
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        toast({ title: C.saveFailed, description: data?.message, variant: "destructive" });
        return;
      }
      setForm(data.settings);
      toast({ title: C.saved });
    } catch {
      toast({ title: C.saveFailed, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  if (loading || !form) {
    return (
      <div className="space-y-3" role="status" aria-label="Loading settings">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  const patchSupport = (part: Partial<PublicSiteSettings["support"]>) =>
    setForm({ ...form, support: { ...form.support, ...part } });

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="site-name">{C.siteNameLabel}</Label>
        <Input
          id="site-name"
          value={form.siteName}
          maxLength={40}
          onChange={(e) => setForm({ ...form, siteName: e.target.value })}
        />
        <p className="text-caption text-muted-foreground">{C.body}</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="support-name">{C.supportNameLabel}</Label>
          <Input
            id="support-name"
            value={form.support.name}
            maxLength={60}
            onChange={(e) => patchSupport({ name: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="support-id">{C.supportIdLabel}</Label>
          <Input
            id="support-id"
            value={form.support.id}
            maxLength={20}
            inputMode="tel"
            onChange={(e) => patchSupport({ id: e.target.value })}
          />
          <p className="text-caption text-muted-foreground">{C.supportIdHelp}</p>
        </div>
      </div>

      <div className="space-y-3">
        <Label>{C.qrLabel}</Label>
        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor="qr-upload"
            className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-border px-4 py-2.5 text-small font-medium transition-colors hover:border-primary/40"
          >
            {uploadingQr ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <ImagePlus className="size-4" aria-hidden />
            )}
            {C.qrUpload}
            <input id="qr-upload" type="file" accept="image/*" className="sr-only" onChange={(e) => void onQrUpload(e)} />
          </label>
          {form.support.qrImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={form.support.qrImageUrl} alt="Support QR code" className="size-20 rounded-lg border border-border bg-white p-1" />
          ) : null}
        </div>
        <p className="text-caption text-muted-foreground">{C.qrHelp}</p>
        <div className="space-y-2">
          <Label htmlFor="qr-url">{C.qrUrlLabel}</Label>
          <Input
            id="qr-url"
            value={form.support.qrImageUrl}
            placeholder="https://…"
            onChange={(e) => patchSupport({ qrImageUrl: e.target.value })}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="support-note">{C.noteLabel}</Label>
        <Textarea
          id="support-note"
          value={form.support.note}
          maxLength={200}
          rows={2}
          onChange={(e) => patchSupport({ note: e.target.value })}
        />
      </div>

      <Button type="button" size="lg" className="rounded-md px-6" onClick={() => void save()} disabled={saving}>
        {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
        {saving ? C.saving : C.save}
      </Button>
    </div>
  );
}
