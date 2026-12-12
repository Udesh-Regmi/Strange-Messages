import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({ page: "onboarding", path: "/onboarding" });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
