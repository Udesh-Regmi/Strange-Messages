"use client";

import { useEffect, useState } from "react";

import { copy } from "@/config/copy";
import { donationConfig } from "@/config/site";
import type { PublicSiteSettings } from "@/modules/site-settings/site-settings.service";

const defaults: PublicSiteSettings = {
  siteName: copy.brand.name,
  support: {
    name: donationConfig.esewa.accountName,
    id: donationConfig.esewa.accountId,
    qrImageUrl: donationConfig.esewa.qrImageUrl,
    note: donationConfig.esewa.note,
  },
};

let cached: Promise<PublicSiteSettings> | null = null;

function loadSiteSettings(): Promise<PublicSiteSettings> {
  cached ??= fetch("/api/site-settings")
    .then((res) => (res.ok ? res.json() : defaults))
    .catch(() => defaults);
  return cached;
}

/** Admin-controlled site name + support details (DB, env fallback). */
export function useSiteSettings(): PublicSiteSettings {
  const [settings, setSettings] = useState<PublicSiteSettings>(defaults);
  useEffect(() => {
    let cancelled = false;
    void loadSiteSettings().then((data) => {
      if (!cancelled && data?.siteName) setSettings(data);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return settings;
}
