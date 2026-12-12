import { NextResponse } from "next/server";
import { z } from "zod";

import { connectToDatabase } from "@/lib/database";
import { getClientIp } from "@/lib/rate-limit";
import UserModel from "@/modules/user/user.model";
import { isBlockedEitherWay } from "@/modules/safety/block.service";
import { enforceRateLimit } from "@/modules/safety/rate-limit.service";
import { getCurrentUserId } from "@/modules/safety/session";
import { filterForFeature } from "@/modules/safety/word-filter.service";

const sendMessageSchema = z.object({
  username: z.string().trim().min(1).max(50),
  content: z
    .string()
    .trim()
    .min(10, "Content must be at least 10 characters")
    .max(400, "Content must be no longer than 400 characters"),
});

export async function POST(request: Request) {
  const parsed = sendMessageSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: "Please write a message of 10–400 characters." },
      { status: 400 },
    );
  }
  const { username, content } = parsed.data;

  // Per-IP + per-target throttle (policy `sendMessage` in config/safety.ts).
  // This endpoint is intentionally anonymous, so the IP bucket is the brake.
  const limited = await enforceRateLimit(
    "sendMessage",
    `${getClientIp(request)}:${username.toLowerCase()}`,
  );
  if (limited) return limited;

  try {
    await connectToDatabase();
    const user = await UserModel.findOne({ username });
    if (!user) {
      return NextResponse.json(
        { success: false, message: "User not found" },
        { status: 404 },
      );
    }
    if (!user.isAcceptingMessages) {
      return NextResponse.json(
        {
          success: false,
          message: "User is not accepting messages at this time",
        },
        { status: 403 },
      );
    }

    // Signed-in senders who are blocked with the recipient are rejected.
    const senderId = await getCurrentUserId();
    if (senderId && (await isBlockedEitherWay(senderId, user._id.toString()))) {
      return NextResponse.json(
        { success: false, message: "You cannot message this person." },
        { status: 403 },
      );
    }

    // Same masking pipeline as every other anonymous surface
    // (profanity → ***, phone/email → *** in anonymous spaces).
    const filtered = filterForFeature("chat", content);
    if (filtered.blocked) {
      return NextResponse.json(
        { success: false, message: "That message contains words we cannot accept." },
        { status: 400 },
      );
    }

    user.messages.push({ content: filtered.text, createdAt: new Date() } as never);
    await user.save();
    return NextResponse.json(
      { success: true, message: "Message sent successfully" },
      { status: 201 },
    );
  } catch (error) {
    console.error("Error sending anonymous message:", error);
    return NextResponse.json(
      { success: false, message: "Error while adding new message to the user" },
      { status: 500 },
    );
  }
}
