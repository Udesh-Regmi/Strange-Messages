"use client";

import Link from "next/link";
import { Mail } from "lucide-react";

import { BrandMark } from "@/components/brand/BrandMark";
import { useCopy } from "@/components/i18n/LanguageProvider";
import { navGroups, routes, siteConfig, supportNavItem } from "@/config/site";
import { useSiteSettings } from "@/hooks/useSiteSettings";

type IconProps = { className?: string };

function GithubIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
      className={className}
    >
      <path d="M12 2C6.48 2 2 6.58 2 12.25c0 4.53 2.87 8.37 6.84 9.73.5.1.68-.22.68-.49 0-.24-.01-.87-.01-1.71-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.36-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.36 9.36 0 0 1 12 6.84c.85 0 1.71.12 2.51.34 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.6.69.49A10.02 10.02 0 0 0 22 12.25C22 6.58 17.52 2 12 2Z" />
    </svg>
  );
}

function LinkedinIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
      className={className}
    >
      <path d="M4.98 3.5A2.5 2.5 0 1 0 5 8.5a2.5 2.5 0 0 0-.02-5ZM3 9.75h4v10.75H3V9.75Zm6.5 0h3.83v1.47h.06c.53-.95 1.84-1.95 3.78-1.95 4.04 0 4.83 2.5 4.83 5.76v5.47h-4v-4.85c0-1.16-.02-2.65-1.7-2.65-1.7 0-1.96 1.26-1.96 2.56v4.94h-4V9.75Z" />
    </svg>
  );
}

function InstagramIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

const socialLinks = [
  { label: "Email", href: `mailto:${siteConfig.socials.email}`, icon: Mail },
  { label: "GitHub", href: siteConfig.socials.github, icon: GithubIcon },
  { label: "LinkedIn", href: siteConfig.socials.linkedin, icon: LinkedinIcon },
  {
    label: "Instagram",
    href: siteConfig.socials.instagram,
    icon: InstagramIcon,
  },
];

export function SiteFooter() {
  const t = useCopy();
  const { siteName } = useSiteSettings();
  return (
    <footer className="mt-20 border-t border-border bg-surface-muted">
      <div className="container-page py-12">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="space-y-4">
            <BrandMark />
            <p className="max-w-sm text-sm leading-6 text-muted-foreground">
              {siteConfig.description}
            </p>
            <p className="text-xs text-muted-foreground">
              {t.footer.builtLine}
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground">{t.footer.exploreHeading}</h3>
            <nav className="grid gap-2 text-sm text-muted-foreground" aria-label={t.footer.exploreHeading}>
              {navGroups.flatMap((group) =>
                group.items
                  .filter((item) => !item.requiresAuth)
                  .map((item) => (
                    <Link
                      key={item.id}
                      href={item.href}
                      className="w-fit transition-colors hover:text-primary"
                    >
                      {item.label}
                    </Link>
                  ))
              )}
              <Link href={supportNavItem.href} className="w-fit transition-colors hover:text-primary">
                {supportNavItem.label}
              </Link>
            </nav>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground">{t.footer.sayHelloHeading}</h3>
            <div className="flex flex-wrap gap-2">
              {socialLinks.map(({ label, href, icon: Icon }) => (
                <Link
                  key={label}
                  href={href}
                  target={href.startsWith("mailto") ? undefined : "_blank"}
                  rel="noreferrer"
                  aria-label={label}
                  className="grid size-10 place-items-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                >
                  <Icon className="size-4" />
                </Link>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              {siteConfig.socials.email}
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {new Date().getFullYear()} {siteName}. All rights
            reserved.
          </p>
          <p>{t.footer.rightsLine}</p>
          <span className="flex items-center gap-4">
            <Link href={routes.help} className="hover:text-primary">Help</Link>
            <Link href={routes.safety} className="hover:text-primary">{t.footer.safetyLink}</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
