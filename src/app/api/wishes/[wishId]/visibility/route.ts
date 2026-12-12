import { NextResponse } from "next/server";
import { z } from "zod";

import { wishVisibilities } from "@/modules/wishes/wish.model";
import { updateWishVisibility } from "@/modules/wishes/wish.service";
import { getCurrentSession } from "@/modules/safety/session";

const bodySchema = z.object({
  visibility: z.enum(wishVisibilities),
  showRelationOnLink: z.boolean().optional(),
  includeOccasionInPublic: z.boolean().optional(),
  includePhotoInPublic: z.boolean().optional(),
  senderDisplayMode: z.enum(["named", "nickname", "secret"]).optional(),
  songNote: z.string().trim().max(200).nullable().optional(),
  yearlyReminder: z.boolean().optional(),
});

type RouteContext = { params: Promise<{ wishId: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const session = await getCurrentSession();
  const username = (session?.user as { username?: string } | undefined)?.username;
  if (!session?.user || !username) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Invalid visibility." }, { status: 400 });
  }

  const { wishId } = await params;
  const { visibility, ...sharing } = parsed.data;
  const result = await updateWishVisibility(wishId, username, visibility, sharing);
  if (!result.ok) {
    const status = result.message === "Wish not found." ? 404 : 403;
    return NextResponse.json({ success: false, message: result.message }, { status });
  }
  return NextResponse.json({ success: true, message: result.message, visibility, publicId: result.publicId ?? null });
}
