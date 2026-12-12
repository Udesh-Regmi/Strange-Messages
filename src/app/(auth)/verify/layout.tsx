import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Verify your email",
  description: "Enter the code we sent you to finish signing up. This page stays private and out of search results.",
  path: "/verify",
  index: false,
});

export default function VerifyLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
