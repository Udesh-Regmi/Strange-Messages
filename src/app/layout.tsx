import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/providers/AppProviders";
import { Toaster } from "@/components/ui/toaster";
import NavigationBar from "@/components/Navbar";
import { AgeGateDialog } from "@/components/safety/AgeGateDialog";
import { PWAInstallPrompt } from "@/components/pwa/PWAInstallPrompt";
import { NextSSRPlugin } from "@uploadthing/react/next-ssr-plugin";
import { extractRouterConfig } from "uploadthing/server";
import { ourFileRouter } from "@/app/api/uploadthing/core";
import { siteConfig } from "@/config/site";
import { EffectsOverlay } from "@/components/effects/EffectsOverlay";
import { rootMetadata } from "@/lib/seo";
import { seoConfig } from "@/config/seo";
import { JsonLd, websiteJsonLd } from "@/components/seo/JsonLd";
import { WebVitalsReporter } from "@/components/metrics/WebVitalsReporter";

const sans = Inter({
  subsets: ["latin"],
  variable: "--font-sans-var",
  display: "swap",
});

const serif = Fraunces({
  subsets: ["latin"],
  variable: "--font-serif-var",
  display: "swap",
});

async function currentSiteName(): Promise<string> {
  try {
    const { getPublicSiteSettings } = await import(
      "@/modules/site-settings/site-settings.service"
    );
    return (await getPublicSiteSettings()).siteName;
  } catch {
    return siteConfig.name;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...rootMetadata(await currentSiteName()),
    icons: { icon: "/icon.svg" },
    manifest: "/manifest.webmanifest",
  };
}

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F7F5F0" },
    { media: "(prefers-color-scheme: dark)", color: "#0B0C10" },
  ],
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${sans.variable} ${serif.variable}`}
    >
      <body className="antialiased">
        <AppProviders>
          <NavigationBar />
          <JsonLd
            id="site-jsonld"
            data={websiteJsonLd(await currentSiteName(), seoConfig.baseUrl, seoConfig.defaultDescription)}
          />
          <AgeGateDialog />
          <EffectsOverlay />
          <NextSSRPlugin routerConfig={extractRouterConfig(ourFileRouter)} />
          <WebVitalsReporter />
          {children}
          <PWAInstallPrompt />
          <Toaster />
        </AppProviders>
      </body>
    </html>
  );
}
