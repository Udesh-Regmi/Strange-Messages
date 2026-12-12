import { NextResponse } from "next/server";
import { authService } from "@/modules/auth/auth.service";
import { signUpSchema } from "@/modules/auth/auth.schemas";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { RATE_LIMITS } from "@/modules/auth/auth.constants";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = await rateLimit({
      key: `sign-up:${ip}`,
      ...RATE_LIMITS.signUp,
    });

    if (!limit.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Too many sign-up attempts. Please try again shortly.",
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = signUpSchema.safeParse(body);

    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "Invalid input";
      return NextResponse.json(
        { success: false, message },
        { status: 400 }
      );
    }

    const result = await authService.registerUser(parsed.data);

    return NextResponse.json(
      { success: result.success, message: result.message },
      { status: result.status }
    );
  } catch (error) {
    console.error(`Error registering user: ${error}`);
    return NextResponse.json(
      { success: false, message: "Error registering user" },
      { status: 500 }
    );
  }
}
