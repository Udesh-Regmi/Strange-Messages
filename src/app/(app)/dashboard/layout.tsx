import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({ page: "dashboard", path: "/dashboard" });

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
