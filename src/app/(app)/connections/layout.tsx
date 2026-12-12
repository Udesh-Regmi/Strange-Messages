import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({ page: "connections", path: "/connections" });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
