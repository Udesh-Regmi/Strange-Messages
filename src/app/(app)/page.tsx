import LandingPage from "@/components/landing/LandingPage";
import { buildMetadata } from "@/lib/seo";
import { landingFaq } from "@/config/copy";
import { JsonLd, faqJsonLd } from "@/components/seo/JsonLd";

export const metadata = buildMetadata({ page: "home", path: "/" });

export default function HomePage() {
  return (
    <>
      <JsonLd id="faq-jsonld" data={faqJsonLd(landingFaq)} />
      <LandingPage />
    </>
  );
}
