"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import type { User } from "next-auth";
import { motion } from "framer-motion";
import {
  Bell,
  Check,
  ChevronDown,
  Copy,
  Languages,
  LogOut,
  Menu,
  Moon,
  Sun,
} from "lucide-react";
import { useTheme } from "next-themes";

import { BrandMark } from "@/components/brand/BrandMark";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useCopy, useLanguage } from "@/components/i18n/LanguageProvider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  accountMenuGroups,
  getUserLinks,
  guestNavItems,
  navGroups,
  routes,
  supportNavItem,
  type NavItem,
} from "@/config/site";
import { useNavBadges } from "@/hooks/useNavBadges";
import { useToast } from "@/hooks/use-toast";
import { fadeUp } from "@/lib/motion";
import { cn } from "@/lib/utils";

type SessionUser = User & {
  username?: string;
  ageConfirmedAt?: string | null;
  role?: string;
};

function useIsActive() {
  const pathname = usePathname();
  return (href: string) => {
    const [path] = href.split("?");
    return path === "/" ? pathname === "/" : pathname.startsWith(path);
  };
}

function itemVisible(
  item: NavItem,
  opts: { authed: boolean; ageConfirmed: boolean; isAdmin: boolean }
): boolean {
  if (item.adminOnly && !opts.isAdmin) return false;
  if (item.requiresAuth && !opts.authed) return false;
  if (item.requiresAge && !(opts.authed && opts.ageConfirmed)) return false;
  return true;
}

function BadgeCount({ value }: { value?: number }) {
  if (!value) return null;
  return (
    <span className="ml-auto rounded-full bg-primary px-1.5 py-0.5 text-[11px] font-semibold leading-none text-primary-foreground">
      {value > 9 ? "9+" : value}
    </span>
  );
}

function CopyLinkRow({
  label,
  href,
  onNavigate,
}: {
  label: string;
  href: string;
  onNavigate?: () => void;
}) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const copy = useCallback(async () => {
    try {
      const url = `${window.location.origin}${href}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "Could not copy the link", variant: "destructive" });
    }
  }, [href, toast]);

  return (
    <div className="flex items-center gap-1 rounded-md px-2 py-1.5">
      <Link
        href={href}
        onClick={onNavigate}
        className="min-w-0 flex-1 truncate text-sm text-foreground hover:text-primary"
      >
        {label}
      </Link>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-7 shrink-0 rounded-md text-muted-foreground hover:text-foreground"
        onClick={() => void copy()}
        aria-label={`Copy ${label}`}
      >
        {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
      </Button>
    </div>
  );
}

function GroupMenu({ groupId }: { groupId: string }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const badges = useNavBadges();
  const group = navGroups.find((g) => g.id === groupId);
  if (!group) return null;

  const user = session?.user as SessionUser | undefined;
  const opts = {
    authed: Boolean(session?.user),
    ageConfirmed: Boolean(user?.ageConfirmedAt),
    isAdmin: user?.role === "admin",
  };
  const visibleItems = group.items.filter((item) => itemVisible(item, opts));
  const groupActive = visibleItems.some((item) =>
    pathname.startsWith(item.href.split("?")[0])
  );
  const GroupIcon = group.icon;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          className={cn(
            "rounded-md px-3 text-sm font-medium text-muted-foreground hover:text-foreground",
            groupActive && "bg-surface-muted text-foreground"
          )}
          aria-current={groupActive ? "page" : undefined}
          data-tour={`nav-${group.id}`}
        >
          <GroupIcon className="size-4" aria-hidden />
          <span className="hidden xl:inline">{group.label}</span>
          <span className="xl:hidden">{group.label}</span>
          <ChevronDown className="size-3.5 opacity-60" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72 rounded-lg border-border bg-popover p-1.5">
        <DropdownMenuLabel className="px-2 pb-1 pt-1.5">
          <span className="block text-sm font-semibold text-foreground">{group.label}</span>
          <span className="block text-xs font-normal text-muted-foreground">{group.description}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const active = pathname.startsWith(item.href.split("?")[0]);
          return (
            <DropdownMenuItem key={item.id} asChild className="rounded-md px-2 py-1.5">
              <Link href={item.href} aria-current={active ? "page" : undefined}>
                <Icon className={cn("size-4 shrink-0", active ? "text-primary" : "text-muted-foreground")} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">{item.label}</span>
                  <HoverCard>
                    <HoverCardTrigger asChild>
                      <span className="block truncate text-xs text-muted-foreground cursor-help" tabIndex={0}>
                        {item.description}
                      </span>
                    </HoverCardTrigger>
                    <HoverCardContent className="w-64">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">What is this?</p>
                      <p className="mt-1 text-small leading-6">{item.description}</p>
                    </HoverCardContent>
                  </HoverCard>
                </span>
                {item.badgeKey ? <BadgeCount value={badges[item.badgeKey]} /> : null}
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function NotificationBellLink() {
  const badges = useNavBadges();
  return (
    <Button asChild variant="ghost" size="icon" className="relative size-9 shrink-0 rounded-md" aria-label="Notifications">
      <Link href={routes.notifications}>
        <Bell className="size-4.5" aria-hidden />
        {badges.unreadNotifications > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-primary px-1 py-0.5 text-[10px] font-semibold leading-none text-primary-foreground">
            {badges.unreadNotifications > 9 ? "9+" : badges.unreadNotifications}
          </span>
        ) : null}
      </Link>
    </Button>
  );
}

function ThemeMenuItem() {
  const { resolvedTheme, setTheme } = useTheme();
  const next = resolvedTheme === "dark" ? "light" : "dark";
  return (
    <DropdownMenuItem className="gap-2" onClick={() => setTheme(next)}>
      {next === "dark" ? <Moon className="size-4" aria-hidden /> : <Sun className="size-4" aria-hidden />}
      Theme: {resolvedTheme === "dark" ? "Dark" : "Light"}
    </DropdownMenuItem>
  );
}

function LanguageMenuItems() {
  const { lang, setLang } = useLanguage();
  return (
    <>
      <DropdownMenuItem className="gap-2" onClick={() => setLang("en")}>
        <Languages className="size-4" aria-hidden />
        English
        {lang === "en" ? <Check className="ml-auto size-4" aria-hidden /> : null}
      </DropdownMenuItem>
      <DropdownMenuItem className="gap-2" onClick={() => setLang("ne")}>
        <Languages className="size-4" aria-hidden />
        नेपाली
        {lang === "ne" ? <Check className="ml-auto size-4" aria-hidden /> : null}
      </DropdownMenuItem>
    </>
  );
}

function AccountMenu({ onNavigate }: { onNavigate?: () => void }) {
  const { data: session } = useSession();
  const badges = useNavBadges();
  const user = session?.user as SessionUser | undefined;
  if (!user) return null;

  const displayName = user.name || user.username || user.email?.split("@")[0] || "You";
  const opts = {
    authed: true,
    ageConfirmed: Boolean(user.ageConfirmedAt),
    isAdmin: user.role === "admin",
  };
  const userLinks = getUserLinks(user);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-10 shrink-0 gap-2 rounded-md px-2" aria-label="Account menu">
          <Avatar className="size-7 ring-1 ring-border">
            <AvatarImage src={user.image || undefined} alt={displayName} />
            <AvatarFallback className="bg-surface-muted text-xs font-semibold text-foreground">
              {displayName.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <span className="hidden max-w-28 truncate text-sm font-medium min-[420px]:inline">
            {displayName}
          </span>
          <ChevronDown className="hidden size-3.5 opacity-60 sm:inline" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 rounded-lg border-border bg-popover p-1.5">
        <DropdownMenuLabel className="px-2 pb-1 pt-1.5">
          <span className="block truncate text-sm font-semibold">{displayName}</span>
          <span className="block truncate text-xs font-normal text-muted-foreground">{user.email}</span>
        </DropdownMenuLabel>

        {accountMenuGroups.map((group) => {
          const items = group.items.filter((item) => itemVisible(item, opts));
          if (group.id !== "your-links" && items.length === 0) return null;
          return (
            <div key={group.id}>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="px-2 pb-0.5 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {group.label}
              </DropdownMenuLabel>
              {group.id === "your-links" &&
                userLinks.map((link) => (
                  <CopyLinkRow key={link.id} label={link.label} href={link.href} onNavigate={onNavigate} />
                ))}
              {items.map((item) => {
                if (group.id === "your-links") return null;
                const Icon = item.icon;
                return (
                  <DropdownMenuItem key={item.id} asChild className="rounded-md px-2 py-1.5">
                    <Link href={item.href} onClick={onNavigate}>
                      <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm">{item.label}</span>
                        <span className="block truncate text-xs text-muted-foreground">{item.description}</span>
                      </span>
                      {item.badgeKey ? <BadgeCount value={badges[item.badgeKey]} /> : null}
                    </Link>
                  </DropdownMenuItem>
                );
              })}
              {group.id === "preferences" && (
                <>
                  <LanguageMenuItems />
                  <ThemeMenuItem />
                </>
              )}
            </div>
          );
        })}

        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="gap-2 rounded-md px-2 py-1.5 text-destructive focus:text-destructive"
          onClick={() => signOut({ callbackUrl: "/" })}
        >
          <LogOut className="size-4" aria-hidden />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SupportButton({ className }: { className?: string }) {
  const SupportIcon = supportNavItem.icon;
  return (
    <Button asChild variant="outline" className={cn("shrink-0 rounded-md", className)}>
      <Link href={supportNavItem.href} aria-label={supportNavItem.label}>
        <SupportIcon className="size-4" aria-hidden />
        <span className="hidden min-[420px]:inline">{supportNavItem.label}</span>
      </Link>
    </Button>
  );
}

export default function NavigationBar() {
  const t = useCopy();
  const pathname = usePathname();
  const { data: session } = useSession();
  const user = session?.user as SessionUser | undefined;
  const authed = Boolean(session?.user);
  const opts = {
    authed,
    ageConfirmed: Boolean(user?.ageConfirmedAt),
    isAdmin: user?.role === "admin",
  };
  const [sheetOpen, setSheetOpen] = useState(false);
  const isActive = useIsActive();

  useEffect(() => {
    setSheetOpen(false);
  }, [pathname]);

  const closeSheet = useCallback(() => setSheetOpen(false), []);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background">
      <div className="container-page flex h-16 items-center justify-between gap-2 sm:gap-4">
        <div className="flex min-w-0 items-center gap-1 lg:gap-2">
          <BrandMark compact className="min-[480px]:hidden" />
          <BrandMark className="hidden min-[480px]:inline-flex" />
          {/* Desktop groups (lg and up) */}
          <nav className="ml-2 hidden items-center gap-1 lg:flex" aria-label="Primary">
            {authed ? (
              navGroups.map((group) => <GroupMenu key={group.id} groupId={group.id} />)
            ) : (
              <>
                {guestNavItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      aria-current={isActive(item.href) ? "page" : undefined}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground",
                        isActive(item.href) && "bg-surface-muted text-foreground"
                      )}
                    >
                      <Icon className="size-4" aria-hidden />
                      {item.label}
                    </Link>
                  );
                })}
              </>
            )}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {authed ? (
            <>
              <NotificationBellLink />
              <ThemeToggle />
              <AccountMenu onNavigate={closeSheet} />
              {/* Support: far right on desktop, sheet bottom on mobile */}
              <span className="hidden lg:inline-flex">
                <SupportButton />
              </span>
            </>
          ) : (
            <>
              <ThemeToggle />
              <Link
                href={routes.signIn}
                className="hidden rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground lg:inline-flex"
              >
                {t.common.signIn}
              </Link>
              <Button asChild className="hidden rounded-md px-4 lg:inline-flex">
                <Link href={routes.signUp}>{t.common.signUp}</Link>
              </Button>
              <span className="hidden lg:inline-flex">
                <SupportButton />
              </span>
            </>
          )}

          {/* Mobile sheet trigger */}
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-md lg:hidden" aria-label={t.common.openMenu}>
                <Menu className="size-5" aria-hidden />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[88vw] max-w-sm overflow-y-auto border-border bg-background p-0">
              <SheetHeader className="border-b border-border px-5 py-4 text-left">
                <SheetTitle asChild>
                  <BrandMark />
                </SheetTitle>
              </SheetHeader>

              <motion.div variants={fadeUp} initial="hidden" animate="show" className="space-y-5 px-4 py-4">
                {authed && (
                  <div>
                    <p className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Your links
                    </p>
                    {getUserLinks(user).map((link) => (
                      <CopyLinkRow key={link.id} label={link.label} href={link.href} onNavigate={closeSheet} />
                    ))}
                  </div>
                )}

                <Accordion type="multiple" className="w-full">
                  {navGroups.map((group) => {
                    const items = group.items.filter((item) => itemVisible(item, opts));
                    if (items.length === 0) return null;
                    const GroupIcon = group.icon;
                    return (
                      <AccordionItem key={group.id} value={group.id} className="border-border">
                        <AccordionTrigger className="px-2 py-3 text-sm font-semibold hover:no-underline">
                          <span className="inline-flex items-center gap-2">
                            <GroupIcon className="size-4 text-primary" aria-hidden />
                            {group.label}
                          </span>
                        </AccordionTrigger>
                        <AccordionContent>
                          <div className="space-y-0.5 pb-2">
                            {items.map((item) => {
                              const Icon = item.icon;
                              return (
                                <Link
                                  key={item.id}
                                  href={item.href}
                                  onClick={closeSheet}
                                  aria-current={isActive(item.href) ? "page" : undefined}
                                  className={cn(
                                    "flex items-center gap-2.5 rounded-md px-2 py-2 text-sm text-foreground transition-colors hover:bg-surface-muted",
                                    isActive(item.href) && "bg-surface-muted font-medium"
                                  )}
                                >
                                  <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate">{item.label}</span>
                                    <span className="block truncate text-xs text-muted-foreground">{item.description}</span>
                                  </span>
                                  {item.badgeKey ? <MobileBadge badgeKey={item.badgeKey} /> : null}
                                </Link>
                              );
                            })}
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    );
                  })}

                  <AccordionItem value="account" className="border-border">
                    <AccordionTrigger className="px-2 py-3 text-sm font-semibold hover:no-underline">
                      Account
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="space-y-0.5 pb-2">
                        {authed ? (
                          <>
                            {accountMenuGroups
                              .filter((g) => g.id !== "your-links")
                              .flatMap((g) => g.items)
                              .filter((item) => itemVisible(item, opts))
                              .map((item) => {
                              const Icon = item.icon;
                              return (
                                <Link
                                  key={item.id}
                                  href={item.href}
                                  onClick={closeSheet}
                                  className="flex items-center gap-2.5 rounded-md px-2 py-2 text-sm text-foreground transition-colors hover:bg-surface-muted"
                                >
                                  <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                                </Link>
                              );
                            })}
                            <div className="px-2 py-2">
                              <LanguageMenuItemsInline />
                            </div>
                            <button
                              type="button"
                              onClick={() => signOut({ callbackUrl: "/" })}
                              className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-sm text-destructive transition-colors hover:bg-surface-muted"
                            >
                              <LogOut className="size-4" aria-hidden />
                              {t.common.logOut}
                            </button>
                          </>
                        ) : (
                          <>
                            {guestNavItems.map((item) => {
                              const Icon = item.icon;
                              return (
                                <Link
                                  key={item.id}
                                  href={item.href}
                                  onClick={closeSheet}
                                  className="flex items-center gap-2.5 rounded-md px-2 py-2 text-sm text-foreground transition-colors hover:bg-surface-muted"
                                >
                                  <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                                  {item.label}
                                </Link>
                              );
                            })}
                            <div className="flex gap-2 px-2 pt-3">
                              <Button asChild variant="outline" className="flex-1 rounded-md">
                                <Link href={routes.signIn} onClick={closeSheet}>{t.common.signIn}</Link>
                              </Button>
                              <Button asChild className="flex-1 rounded-md">
                                <Link href={routes.signUp} onClick={closeSheet}>{t.common.signUp}</Link>
                              </Button>
                            </div>
                          </>
                        )}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>

                <div className="border-t border-border pt-4">
                  <Button asChild className="w-full rounded-md lg:hidden" onClick={closeSheet}>
                    <Link href={supportNavItem.href}>
                      <HeartHandshakeInline />
                      {supportNavItem.label}
                    </Link>
                  </Button>
                </div>
              </motion.div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

function g_idNotYourLinks(item: NavItem) {
  return item.id !== "your-link" && item.id !== "my-vibe-page";
}

function MobileBadge({ badgeKey }: { badgeKey: NonNullable<NavItem["badgeKey"]> }) {
  const badges = useNavBadges();
  return <BadgeCount value={badges[badgeKey]} />;
}

function HeartHandshakeInline() {
  const Icon = supportNavItem.icon;
  return <Icon className="size-4" aria-hidden />;
}

function LanguageMenuItemsInline() {
  const { lang, setLang } = useLanguage();
  return (
    <div className="flex items-center gap-2">
      <Languages className="size-4 text-muted-foreground" aria-hidden />
      <Button
        type="button"
        variant={lang === "en" ? "secondary" : "ghost"}
        size="sm"
        className="rounded-md"
        onClick={() => setLang("en")}
        aria-pressed={lang === "en"}
      >
        English
      </Button>
      <Button
        type="button"
        variant={lang === "ne" ? "secondary" : "ghost"}
        size="sm"
        className="rounded-md"
        onClick={() => setLang("ne")}
        aria-pressed={lang === "ne"}
      >
        नेपाली
      </Button>
    </div>
  );
}
