import { VerifyForm } from "@/modules/auth/components";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({ title: "Verify your email account", description: "Enter the code we sent to your email to activate your account and finish signing up.", path: "/verify", index: false });

export default async function VerifyAccountPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  return <VerifyForm username={decodeURIComponent(username)} />;
}
