import { ResetPasswordForm } from "@/modules/auth/components";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({ title: "Reset your password", description: "Choose a new password for your account to finish resetting your sign-in credentials.", path: "/reset-password", index: false });

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; email?: string }>;
}) {
  const { token, email } = await searchParams;
  return (
    <ResetPasswordForm token={token ?? ""} email={email ?? ""} />
  );
}
