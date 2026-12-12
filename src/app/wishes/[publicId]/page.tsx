import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { PublicWishView } from "@/components/wish/PublicWishView";
import { fetchPublicWishByPublicId } from "@/modules/wishes/wish.service";
import { lovedWishIdsFor } from "@/modules/wish-love/wish-love.service";
import { getCurrentUserId } from "@/modules/safety/session";
import { connectToDatabase } from "@/lib/database";
import { buildMetadata, snippet } from "@/lib/seo";
import { routes } from "@/config/site";
import { seoConfig } from "@/config/seo";
import { JsonLd, breadcrumbJsonLd } from "@/components/seo/JsonLd";
import { business } from "@/lib/metrics";
import { copy } from "@/config/copy";
import Wish from "@/modules/wishes/wish.model";

export const dynamic = "force-dynamic";

const getPublicWish = cache(fetchPublicWishByPublicId);

type PageProps = { params: Promise<{ publicId: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { publicId } = await params;
  const wish = await getPublicWish(publicId);
  if (!wish) {
    return buildMetadata({ title: "Wish not found", path: routes.publicWish(publicId), index: false });
  }
  // Message only: public views never carry names or relationship.
  const rawTitle = snippet(wish.description, 34);
  const titleCore = rawTitle.length >= 11 ? rawTitle : "A shared wish from someone kind";
  let description = snippet(wish.description, 150);
  if (description.length < 70) {
    description = `${description} A stranger left this wish for you to open and enjoy today.`.slice(0, 160);
  }
  return buildMetadata({
    title: titleCore,
    description,
    path: routes.publicWish(publicId),
    type: "article",
    image: wish.imageUrls?.[0] ?? undefined,
  });
}

export default async function PublicWishPage({ params }: PageProps) {
  const { publicId } = await params;
  const wish = await getPublicWish(publicId);
  if (!wish) notFound();
  business.wishView("public");

  let lovedByMe = false;
  const userId = await getCurrentUserId();
  if (userId) {
    await connectToDatabase();
    const doc = await Wish.findOne({ publicId }).select("wishId").lean<{ wishId: string } | null>();
    if (doc) {
      const loved = await lovedWishIdsFor(userId, [doc.wishId]);
      lovedByMe = loved.has(doc.wishId);
    }
  }

  return (
    <>
      <JsonLd
        id="wish-breadcrumb-jsonld"
        data={breadcrumbJsonLd(
          [
            { name: copy.nav.home, path: routes.home },
            { name: copy.feed.title, path: routes.feed },
            { name: copy.publicWish.title, path: routes.publicWish(publicId) },
          ],
          seoConfig.baseUrl,
        )}
      />
      <PublicWishView wish={{ ...wish, lovedByMe }} />
    </>
  );
}
