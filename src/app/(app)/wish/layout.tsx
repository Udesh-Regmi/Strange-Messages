import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({ page: "wishCreate", path: "/wish" });

export default function WishLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
