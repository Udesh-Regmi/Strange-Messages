import { render } from "@react-email/render";
import type { ApiResponse } from "@/types/ApiResponse";
import VerificationsEmail from "../../emails/verificationEmail";
import { env } from "@/lib/env";
import { sendMail } from "@/lib/mailer";

export async function sendVerificationEmail(
  email: string,
  username: string,
  verifyCode: string
): Promise<ApiResponse> {
  try {
    const emailHtml = await render(
      VerificationsEmail({ username, otp: verifyCode })
    );

    if (!env.email.user || !env.email.pass) {
      if (!env.isProduction) {
        console.info(
          `[auth] Email not configured. Verification code for ${email}: ${verifyCode}`
        );
        return {
          success: true,
          message: "Verification email skipped (email service not configured)",
        };
      }
      return {
        success: false,
        message: "Email service is not configured",
      };
    }

    const result = await sendMail({
      to: email,
      subject: "Strange Messages | Verification Code",
      html: emailHtml,
    });

    return {
      success: result.success,
      message: result.success
        ? "Verification email sent successfully"
        : result.message,
    };
  } catch (error) {
    console.error("Error sending verification email:", error);
    return {
      success: false,
      message: "Failed to send verification email",
    };
  }
}
