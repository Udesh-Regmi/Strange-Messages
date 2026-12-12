import type { Metadata } from "next";

import { AppShell } from "@/components/layout/AppShell";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({ page: "signIn", path: "/sign-in" });

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell showFooter={false}>{children}</AppShell>;
}
