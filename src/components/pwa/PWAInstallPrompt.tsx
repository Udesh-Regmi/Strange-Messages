"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { copy } from "@/config/copy";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISSED_KEY = "pwa-install-dismissed";

/** "Add to home screen" prompt when the browser offers installation. */
export function PWAInstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(DISMISSED_KEY)) return;
    } catch {
      // storage unavailable: still show once
    }
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  if (!deferred) return null;

  const dismiss = () => {
    try {
      window.sessionStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // ignore
    }
    setDeferred(null);
  };

  const install = async () => {
    await deferred.prompt();
    dismiss();
  };

  return (
    <div className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md rounded-lg border border-border bg-card p-4 shadow-pop">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-small font-semibold text-foreground">{copy.pwa.installTitle}</p>
          <p className="mt-1 text-caption text-muted-foreground">{copy.pwa.installBody}</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 rounded-md text-muted-foreground"
          onClick={dismiss}
          aria-label={copy.pwa.dismiss}
        >
          <X className="size-4" aria-hidden />
        </Button>
      </div>
      <Button type="button" className="mt-3 w-full rounded-md" onClick={() => void install()}>
        <Download className="size-4" aria-hidden />
        {copy.pwa.install}
      </Button>
    </div>
  );
}
