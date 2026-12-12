import { connectToDatabase } from '@/lib/database';
import { business, withMetrics } from "@/lib/metrics";
import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import Wish from '@/modules/wishes/wish.model';
import { v4 as uuidv4 } from 'uuid';
import { authOptions } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { normalizeVisibility, isWishOwner } from "@/lib/wish";
import { resolveCelebrationPresetId } from "@/lib/celebration";
import { newPublicId, toLinkView, toOwnerView, toPublicView, PUBLIC_WISH_PROJECTION } from "@/modules/wishes/wish.presenter";

export const dynamic = "force-dynamic";

/** Server-side mirror of the wizard rules (config/wishSteps.ts). `createdBy`
 *  is deliberately absent: the owner is always derived from the session,
 *  never trusted from the request body. */
const createWishSchema = z.object({
    recipientName: z.string().trim().min(1).max(50),
    occassion: z.string().trim().min(1).max(50),
    dateOfBirth: z
        .string()
        .refine((value) => {
            const date = new Date(value);
            return !Number.isNaN(date.getTime()) && date.getTime() <= Date.now();
        }, "dateOfBirth must be a valid past date"),
    description: z.string().trim().min(10).max(1000),
    relationship: z.string().trim().min(1).max(50),
    imageUrls: z.array(z.string().max(2048)).max(5).optional().default([]),
    visibility: z.enum(["private", "unlisted", "community"]).optional(),
    scheduledFor: z.string().optional(),
    showRelationOnLink: z.boolean().optional(),
    includeOccasionInPublic: z.boolean().optional(),
    includePhotoInPublic: z.boolean().optional(),
    senderDisplayMode: z.enum(["named", "nickname", "secret"]).optional(),
    songNote: z.string().trim().max(200).optional(),
});

async function POSTHandler(request: Request) {
    const session = await getServerSession(authOptions);

    if (!session) {
        return NextResponse.json(
            { success: false, message: "Unauthorized" },
            { status: 401 }
        );
    }

    const createdBy = (session.user as { username?: string; name?: string } | undefined)
        ?.username ?? (session.user as { name?: string } | undefined)?.name;
    if (!createdBy) {
        return NextResponse.json(
            { success: false, message: "Could not determine the signed-in user." },
            { status: 401 }
        );
    }

    const limited = await rateLimit({
        key: `wish-create:${createdBy}`,
        limit: 30,
        windowSeconds: 3600,
    });
    if (!limited.success) {
        return NextResponse.json(
            { success: false, message: "You are creating wishes too quickly. Please wait a while." },
            { status: 429, headers: { "Retry-After": String(3600) } }
        );
    }

    const parsed = createWishSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
        return NextResponse.json(
            { success: false, message: "Please check the wish details and try again." },
            { status: 400 }
        );
    }
    const {
        recipientName, occassion, dateOfBirth, description, relationship, imageUrls, visibility, scheduledFor,
        showRelationOnLink, includeOccasionInPublic, includePhotoInPublic, senderDisplayMode, songNote,
    } = parsed.data;

    try {
        await connectToDatabase();

        // Generate unique wishId
        const wishId = uuidv4();
        const normalizedVisibility = normalizeVisibility(visibility);

        // Create new wish. The celebration preset is resolved here,
        // server-side — public reads never need the relationship (Phase A/B).
        const wish = await Wish.create({
            recipientName,
            dateOfBirth,
            description,
            relationship,
            occassion,
            imageUrls,
            createdBy,
            wishId,
            visibility: normalizedVisibility,
            scheduledFor: scheduledFor && !Number.isNaN(Date.parse(scheduledFor)) ? new Date(scheduledFor) : undefined,
            publicId: normalizedVisibility === "community" ? newPublicId() : undefined,
            showRelationOnLink: showRelationOnLink !== false,
            includeOccasionInPublic: includeOccasionInPublic !== false,
            includePhotoInPublic: includePhotoInPublic === true,
            senderDisplayMode: senderDisplayMode ?? "named",
            songNote: typeof songNote === "string" && songNote.trim() ? songNote.trim().slice(0, 200) : undefined,
            celebrationPresetId: resolveCelebrationPresetId({ occasion: occassion, relationship }),
        });

        business.wishCreated(normalizedVisibility);
        return NextResponse.json({
            success: true,
            message: 'Wish created successfully',
            wishId,
            wish: toOwnerView(wish.toObject()),
        });
    } catch (error) {
        console.error('Error creating wish:', error);
        return NextResponse.json(
            { success: false, message: 'Error creating wish' },
            { status: 500 }
        );
    }
}

async function GETHandler(request: Request) {
    try {
        // Connect to database
        await connectToDatabase();

        // Get query parameters
        const { searchParams } = new URL(request.url);
        const wishId = searchParams.get('wishId');

        if (wishId) {
            // Get specific wish, enforcing visibility.
            const wish = await Wish.findOne({ wishId }).lean();
            if (!wish) {
                return NextResponse.json(
                    { message: 'Wish not found' },
                    { status: 404 }
                );
            }
            const visibility = normalizeVisibility(wish.visibility as string | undefined);
            if (visibility === "private") {
                const session = await getServerSession(authOptions);
                const username = (session?.user as { username?: string } | undefined)?.username;
                if (!isWishOwner(wish, username)) {
                    return NextResponse.json(
                        { message: 'This wish is not available' },
                        { status: 404 }
                    );
                }
            }
            return NextResponse.json(toLinkView(wish));
        }

        // Public listing: community wishes only, never hidden ones,
        // public DTOs via the privacy projection.
        const wishesLive = await Wish.find({
            visibility: "community",
            isHiddenByReports: { $ne: true },
            publicId: { $exists: true, $ne: null },
            $or: [
                { scheduledFor: { $exists: false } },
                { scheduledFor: null },
                { scheduledFor: { $lte: new Date() } },
            ],
        })
            .select(PUBLIC_WISH_PROJECTION)
            .sort({ createdAt: -1 });
        return NextResponse.json(wishesLive.map((w) => toPublicView(w)).filter(Boolean));
    } catch (error) {
        console.error('Error fetching wishes:', error);
        return NextResponse.json(
            { message: 'Error fetching wishes' },
            { status: 500 }
        );
    }
}

export const POST = withMetrics("/api/wish", POSTHandler);
export const GET = withMetrics("/api/wish", GETHandler);
