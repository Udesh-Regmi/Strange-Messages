import { NextResponse } from "next/server";
import { authService } from "@/modules/auth/auth.service";
import { verifySchema } from "@/modules/auth/auth.schemas";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { RATE_LIMITS } from "@/modules/auth/auth.constants";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = await rateLimit({
      key: `verify:${ip}`,
      ...RATE_LIMITS.verify,
    });

    if (!limit.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Too many verification attempts. Please try again shortly.",
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { username, code } = body ?? {};

    if (typeof username !== "string" || !username.trim()) {
      return NextResponse.json(
        { success: false, message: "Username is required" },
        { status: 400 }
      );
    }

    const parsed = verifySchema.safeParse({ code });
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message ?? "Invalid code",
        },
        { status: 400 }
      );
    }

    const result = await authService.verifyEmail(
      decodeURIComponent(username),
      parsed.data.code
    );

    return NextResponse.json(
      { success: result.success, message: result.message },
      { status: result.status }
    );
  } catch (error) {
    console.error(`Error verifying user: ${error}`);
    return NextResponse.json(
      { success: false, message: "Error verifying user" },
      { status: 500 }
    );
  }
}
