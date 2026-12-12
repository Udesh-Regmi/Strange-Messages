import { SignUpForm } from "@/modules/auth/components";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({ page: "signUp", path: "/sign-up" });

export default function SignUpPage() {
  return <SignUpForm />;
}
