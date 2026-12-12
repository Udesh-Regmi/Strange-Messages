import type { Metadata } from "next";
import { cache } from "react";

import { AppShell } from "@/components/layout/AppShell";
import { JsonLd, breadcrumbJsonLd } from "@/components/seo/JsonLd";
import { copy } from "@/config/copy";
import { routes } from "@/config/site";
import { seoConfig } from "@/config/seo";
import { buildMetadata, snippet } from "@/lib/seo";
import { getPublicVibeCard } from "@/modules/vibe-card/vibe-card.service";

const getCard = cache(async (username: string) => {
  try {
    return await getPublicVibeCard(username);
  } catch {
    return null;
  }
});

type LayoutProps = { children: React.ReactNode; params: Promise<{ username: string }> };

export async function generateMetadata({ params }: LayoutProps): Promise<Metadata> {
  const { username } = await params;
  const card = await getCard(username);
  if (!card) {
    return buildMetadata({
      title: "Profile not found",
      path: routes.vibeProfile(username),
      index: false,
    });
  }
  // Only fields the owner made public (the gated view) may appear here.
  const displayName = card.hideUsername ? null : card.nickname || card.username;
  const parts: string[] = [];
  if (displayName) parts.push(displayName);
  if (card.greenFlag) parts.push(card.greenFlag);
  if (card.interests.length > 0) parts.push(`Interests: ${card.interests.slice(0, 4).join(", ")}`);
  const description = snippet(
    parts.join(" · ") || "A Vibe Card on Strange Messages.",
    150,
  ).padEnd(0);
  return buildMetadata({
    title: `${displayName ?? "Someone"} — Vibe Card`,
    description:
      description.length >= 70
        ? description
        : `${description} See this Vibe Card and ask something kindly, anonymously.`.slice(0, 160),
    path: routes.vibeProfile(username),
    type: "profile",
  });
}

export default async function VibeProfileLayout({ children, params }: LayoutProps) {
  const { username } = await params;
  return (
    <AppShell>
      <JsonLd
        id="profile-breadcrumb-jsonld"
        data={breadcrumbJsonLd(
          [
            { name: copy.nav.home, path: routes.home },
            { name: username, path: routes.vibeProfile(username) },
          ],
          seoConfig.baseUrl,
        )}
      />
      {children}
    </AppShell>
  );
}
