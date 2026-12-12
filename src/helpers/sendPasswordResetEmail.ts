import { render } from "@react-email/render";
import type { ApiResponse } from "@/types/ApiResponse";
import ResetPasswordEmail from "../../emails/resetPasswordEmail";
import { env } from "@/lib/env";
import { sendMail } from "@/lib/mailer";

export async function sendPasswordResetEmail(
  email: string,
  username: string,
  resetUrl: string
): Promise<ApiResponse> {
  try {
    const emailHtml = await render(
      ResetPasswordEmail({ username, resetUrl })
    );

    if (!env.email.user || !env.email.pass) {
      if (!env.isProduction) {
        console.info(
          `[auth] Email not configured. Password reset link for ${email}: ${resetUrl}`
        );
        return {
          success: true,
          message: "Password reset email skipped (email service not configured)",
        };
      }
      return {
        success: false,
        message: "Email service is not configured",
      };
    }

    const result = await sendMail({
      to: email,
      subject: "Strange Messages | Reset your password",
      html: emailHtml,
    });

    return {
      success: result.success,
      message: result.success
        ? "Password reset email sent successfully"
        : result.message,
    };
  } catch (error) {
    console.error("Error sending password reset email:", error);
    return {
      success: false,
      message: "Failed to send password reset email",
    };
  }
}
