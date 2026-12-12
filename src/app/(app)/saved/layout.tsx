import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({ page: "saved", path: "/saved" });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
