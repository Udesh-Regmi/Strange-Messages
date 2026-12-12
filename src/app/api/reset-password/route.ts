import { NextResponse } from "next/server";
import { authService } from "@/modules/auth/auth.service";
import { resetPasswordSchema } from "@/modules/auth/auth.schemas";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { RATE_LIMITS } from "@/modules/auth/auth.constants";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = await rateLimit({
      key: `reset-password:${ip}`,
      ...RATE_LIMITS.resetPassword,
    });

    if (!limit.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Too many attempts. Please try again later.",
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = resetPasswordSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message ?? "Invalid input",
        },
        { status: 400 }
      );
    }

    const result = await authService.resetPassword({
      token: parsed.data.token,
      email: parsed.data.email,
      password: parsed.data.password,
    });

    return NextResponse.json(
      { success: result.success, message: result.message },
      { status: result.status }
    );
  } catch (error) {
    console.error(`Error resetting password: ${error}`);
    return NextResponse.json(
      { success: false, message: "Error resetting password" },
      { status: 500 }
    );
  }
}
