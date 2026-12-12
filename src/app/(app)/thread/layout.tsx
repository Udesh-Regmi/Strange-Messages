import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({ page: "threadList", path: "/thread" });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
