import type { Metadata } from "next";

import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: "Send a message — Strange Messages",
  description: "Send an anonymous message. The sender is never shown.",
};

export default function UserLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
