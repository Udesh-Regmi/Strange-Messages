import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({ page: "settings", path: "/settings" });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
