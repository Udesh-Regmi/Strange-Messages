import nodemailer, { type Transporter } from "nodemailer";
import { env } from "@/lib/env";

declare global {
  // eslint-disable-next-line no-var
  var __mailTransporter: Transporter | undefined;
}

export function getTransporter(): Transporter | null {
  const { user, pass } = env.email;
  if (!user || !pass) {
    return null;
  }

  if (global.__mailTransporter) {
    return global.__mailTransporter;
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });

  global.__mailTransporter = transporter;
  return transporter;
}

export type SendMailInput = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

export type SendMailResult = { success: boolean; message: string };

export async function sendMail({
  to,
  subject,
  html,
  text,
}: SendMailInput): Promise<SendMailResult> {
  const transporter = getTransporter();

  if (!transporter) {
    console.warn(
      `[mailer] EMAIL_USER/EMAIL_PASS not configured. Skipping email to ${to} (${subject}).`
    );
    return {
      success: false,
      message: "Email service is not configured",
    };
  }

  try {
    await transporter.sendMail({
      from: env.email.from,
      to,
      subject,
      html,
      text,
    });
    return { success: true, message: "Email sent successfully" };
  } catch (error) {
    console.error("[mailer] failed to send email:", error);
    return { success: false, message: "Failed to send email" };
  }
}
