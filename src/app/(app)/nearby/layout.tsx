import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({ page: "nearby", path: "/nearby" });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
