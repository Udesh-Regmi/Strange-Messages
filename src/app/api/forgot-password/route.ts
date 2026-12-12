import { NextResponse } from "next/server";
import { authService } from "@/modules/auth/auth.service";
import { forgotPasswordSchema } from "@/modules/auth/auth.schemas";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { RATE_LIMITS } from "@/modules/auth/auth.constants";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = await rateLimit({
      key: `forgot-password:${ip}`,
      ...RATE_LIMITS.forgotPassword,
    });

    if (!limit.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Too many reset requests. Please try again later.",
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = forgotPasswordSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message ?? "Invalid email",
        },
        { status: 400 }
      );
    }

    const result = await authService.requestPasswordReset(parsed.data.email);

    return NextResponse.json(
      { success: result.success, message: result.message },
      { status: result.status }
    );
  } catch (error) {
    console.error(`Error requesting password reset: ${error}`);
    return NextResponse.json(
      { success: false, message: "Error requesting password reset" },
      { status: 500 }
    );
  }
}
