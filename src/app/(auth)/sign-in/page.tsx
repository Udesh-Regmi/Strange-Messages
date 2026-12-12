import { SignInForm } from "@/modules/auth/components";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({ page: "signIn", path: "/sign-in" });

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const { callbackUrl: rawCallbackUrl } = await searchParams;
  const callbackUrl = rawCallbackUrl?.startsWith("/")
    ? rawCallbackUrl
    : "/dashboard";

  return <SignInForm callbackUrl={callbackUrl} />;
}
