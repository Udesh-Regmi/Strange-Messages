import type { Metadata } from "next";

import BuyMeCoffeeView from "@/components/support/BuyMeCoffeeView";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({ page: "support", path: "/buy-me-coffee" });

export default function BuyMeCoffeePage() {
  return <BuyMeCoffeeView />;
}
