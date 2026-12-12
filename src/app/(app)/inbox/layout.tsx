import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({ page: "inbox", path: "/inbox" });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
