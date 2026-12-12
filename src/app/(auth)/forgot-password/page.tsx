import { ForgotPasswordForm } from "@/modules/auth/components";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({ title: "Forgot your password", description: "Request a password reset link for your account, then choose a new password safely.", path: "/forgot-password", index: false });

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
