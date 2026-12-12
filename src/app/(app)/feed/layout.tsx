import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({ page: "feed", path: "/feed" });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
