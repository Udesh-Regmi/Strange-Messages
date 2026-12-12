import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({ page: "notifications", path: "/notifications" });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
