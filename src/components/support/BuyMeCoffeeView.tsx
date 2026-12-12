"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Coffee,
  Copy,
  Heart,
  QrCode,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

import { motion } from "framer-motion";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { copy } from "@/config/copy";
import { routes, donationConfig } from "@/config/site";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { useToast } from "@/hooks/use-toast";
import { fadeUp, staggerContainer } from "@/lib/motion";
import { cn } from "@/lib/utils";

const stepIcons = [Smartphone, QrCode, Heart];

export default function BuyMeCoffeeView() {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [amount, setAmount] = useState<number | null>(null);
  const { suggestedAmounts, impact } = donationConfig;
  const siteSettings = useSiteSettings();
  const esewa = {
    accountName: siteSettings.support.name,
    accountId: siteSettings.support.id,
    qrImageUrl: siteSettings.support.qrImageUrl,
    note: siteSettings.support.note,
  };

  const hasQr = Boolean(esewa.qrImageUrl);
  const hasAccount = !esewa.accountId.includes("XXXX");

  const copyAccount = async () => {
    try {
      await navigator.clipboard.writeText(esewa.accountId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
      toast({ title: copy.buyMeCoffee.copyFailed, variant: "destructive" });
    }
  };

  return (
    <div className="relative isolate overflow-hidden bg-background">

      <div className="container-page py-12 sm:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="brand" className="rounded-full px-3 py-1">
            <Coffee className="size-3" />
            {copy.buyMeCoffee.eyebrow}
          </Badge>
          <h1 className="mt-4 text-balance font-display text-h1">
            {copy.buyMeCoffee.titleLine1}{" "}
            <span className="block sm:inline">{copy.buyMeCoffee.titleLine2}</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-muted-foreground">
            {copy.buyMeCoffee.body}
          </p>
        </div>

        <div className="mt-12 grid items-start gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="overflow-hidden rounded-lg border border-border bg-card shadow-card">
            <div className="relative bg-primary p-6 text-primary-foreground">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="grid size-9 place-items-center rounded-lg bg-primary-foreground/15">
                    <Coffee className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold">eSewa</p>
                    <p className="text-[11px] text-primary-foreground/70">
                      Tap to support in Nepal
                    </p>
                  </div>
                </div>
                <ShieldCheck className="size-5 text-primary-foreground/80" aria-hidden />
              </div>

              <div className="mt-6 rounded-lg bg-white p-4 shadow-card">
                {hasQr ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={esewa.qrImageUrl}
                    alt={`eSewa QR code for ${esewa.accountName}`}
                    className="mx-auto aspect-square w-full max-w-60 rounded-lg object-contain"
                  />
                ) : (
                  <div className="mx-auto grid aspect-square w-full max-w-60 place-items-center rounded-lg border-2 border-dashed border-border bg-surface-muted p-6 text-center">
                    <div>
                      <span className="mx-auto grid size-12 place-items-center rounded-lg bg-surface-muted text-primary">
                        <QrCode className="size-6" />
                      </span>
                      <p className="mt-3 text-sm font-medium text-foreground">
                        {copy.buyMeCoffee.qrSoonTitle}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-muted-foreground">
                        {copy.buyMeCoffee.qrSoonBody.split("NEXT_PUBLIC")[0]}{" "}
                        <code className="rounded bg-surface-strong px-1 py-0.5 text-[10px]">
                          NEXT_PUBLIC_ESEWA_QR_IMAGE
                        </code>
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 rounded-lg bg-primary-foreground/10 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-primary-foreground/60">
                    {copy.buyMeCoffee.nameLabel}
                  </p>
                  <p className="truncate text-sm font-semibold">
                    {esewa.accountName}
                  </p>
                </div>
                <div className="min-w-0 border-l border-primary-foreground/20 pl-3 text-right">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-primary-foreground/60">
                    {copy.buyMeCoffee.idLabel}
                  </p>
                  <p className="truncate text-sm font-semibold">
                    {esewa.accountId}
                  </p>
                </div>
              </div>

              <Button
                onClick={copyAccount}
                disabled={!hasAccount}
                className="mt-3 w-full rounded-md bg-primary-foreground text-primary hover:bg-primary-foreground/90"
              >
                {copied ? (
                  <>
                    <Check className="size-4" />
                    {copy.buyMeCoffee.copied}
                  </>
                ) : (
                  <>
                    <Copy className="size-4" />
                    {copy.buyMeCoffee.copyId}
                  </>
                )}
              </Button>
            </div>
            <p className="p-4 text-center text-xs leading-6 text-muted-foreground">
              {esewa.note}
            </p>
          </div>

          <div className="space-y-6">
            <div className="rounded-lg border border-border bg-card p-6 shadow-card sm:p-8">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-h2">{copy.buyMeCoffee.pickTitle}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {copy.buyMeCoffee.pickBody}
                  </p>
                </div>
                <Coffee className="size-5 text-primary" aria-hidden />
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {suggestedAmounts.map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setAmount(value)}
                    className={cn(
                      "rounded-lg border border-border px-3 py-3 text-sm font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground",
                      amount === value &&
                        "border-primary/50 bg-primary/10 text-primary"
                    )}
                  >
                    Rs {value}
                  </button>
                ))}
              </div>

              <div className="mt-5 rounded-lg bg-surface-muted p-4">
                <p className="text-sm font-medium text-foreground">
                  {amount ? copy.buyMeCoffee.amountChosen(amount) : copy.buyMeCoffee.amountNone}
                </p>
                <p className="mt-1 text-xs leading-6 text-muted-foreground">
                  {copy.buyMeCoffee.paymentsNote}
                </p>
              </div>

              <motion.div
                variants={staggerContainer}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, amount: 0.3 }}
                className="mt-6 space-y-4"
              >
                {copy.buyMeCoffee.steps.map(({ title, description }, index) => {
                  const Icon = stepIcons[index] ?? Coffee;
                  return (
                  <motion.div variants={fadeUp} key={title} className="flex gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-muted text-primary">
                      <Icon className="size-4" />
                    </span>
                    <div>
                      <p className="text-sm font-medium">
                        {index + 1}. {title}
                      </p>
                      <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                        {description}
                      </p>
                    </div>
                  </motion.div>
                  );
                })}
              </motion.div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {impact.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="card-hover rounded-lg border border-border bg-card p-4 shadow-card"
                >
                  <span className="grid size-8 place-items-center rounded-lg bg-surface-muted text-primary">
                    <Icon className="size-4" />
                  </span>
                  <p className="mt-3 text-sm font-semibold">{title}</p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    {description}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-col items-start justify-between gap-3 rounded-lg border border-border bg-surface-muted p-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold">{copy.buyMeCoffee.preferTitle}</p>
                <p className="mt-1 text-xs text-muted-foreground">{copy.buyMeCoffee.preferBody}</p>
              </div>
              <Button asChild variant="outline" className="rounded-md">
                <Link href={routes.wishCreate}>
                  {copy.buyMeCoffee.makeWish}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
