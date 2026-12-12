import { NextResponse } from "next/server";
import { authService } from "@/modules/auth/auth.service";
import { checkUsernameSchema } from "@/modules/auth/auth.schemas";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { RATE_LIMITS } from "@/modules/auth/auth.constants";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = await rateLimit({
      key: `check-username:${ip}`,
      ...RATE_LIMITS.checkUsername,
    });

    if (!limit.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Too many requests. Please slow down.",
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = checkUsernameSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message:
            parsed.error.issues[0]?.message ?? "Invalid request body",
        },
        { status: 400 }
      );
    }

    const result = await authService.checkUsernameAvailability(
      parsed.data.username
    );

    return NextResponse.json(
      { success: result.success, message: result.message },
      { status: result.status }
    );
  } catch (error) {
    console.error(`Error checking username: ${error}`);
    return NextResponse.json(
      { success: false, message: "Error checking username" },
      { status: 500 }
    );
  }
}
