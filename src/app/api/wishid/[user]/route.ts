import { connectToDatabase } from "@/lib/db";
import { NextResponse } from "next/server";
import Wish from "@/model/wishModel";
import { getCurrentSession } from "@/modules/safety/session";
import { ensurePublicId } from "@/modules/wishes/wish.service";
import {
  toOwnerView,
  toPublicView,
} from "@/modules/wishes/wish.presenter";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ user: string }> }
) {
  try {
    await connectToDatabase();
    const { user: createdBy } = await params;

    if (!createdBy) {
      return NextResponse.json([]);
    }

    // Owner (dashboard) sees the full owner view of their own wishes.
    // Everyone else only ever receives public DTOs — no names, no
    // relationship, no share ids (presenter allow list).
    const session = await getCurrentSession();
    const viewerUsername =
      (session?.user as { username?: string } | undefined)?.username ?? null;
    const isOwner = viewerUsername === createdBy;

    if (isOwner) {
      const wishes = await Wish.find({ createdBy })
        .sort({ createdAt: -1 })
        .lean();
      const { SavedItemModel } = await import("@/modules/saved/saved.model");
      const views = [];
      for (const wish of wishes) {
        if (wish.visibility === "community" && !wish.publicId) {
          wish.publicId = (await ensurePublicId(wish)) ?? wish.publicId;
        }
        const savesCount = await SavedItemModel.countDocuments({
          targetType: "wish",
          targetId: { $in: [wish.wishId, wish.publicId].filter(Boolean) },
        });
        views.push(toOwnerView({ ...wish, savesCount }));
      }
      return NextResponse.json(views);
    }

    const wishes = await Wish.find({
      createdBy,
      visibility: "community",
      isHiddenByReports: { $ne: true },
      publicId: { $exists: true, $ne: null },
      $or: [
        { scheduledFor: { $exists: false } },
        { scheduledFor: null },
        { scheduledFor: { $lte: new Date() } },
      ],
    })
      .select(
        "publicId description occassion imageUrls includeOccasionInPublic includePhotoInPublic celebrationPresetId lovesCount createdAt"
      )
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(wishes.map(toPublicView).filter(Boolean));
  } catch (error) {
    console.error("Error fetching wishes:", error);
    return NextResponse.json(
      { message: "Error fetching wishes" },
      { status: 500 }
    );
  }
}
