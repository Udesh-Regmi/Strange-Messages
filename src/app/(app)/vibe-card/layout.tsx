import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({ page: "vibeCardEdit", path: "/vibe-card" });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
