import crypto from "crypto";
import bcrypt from "bcryptjs";
import { env } from "@/lib/env";
import { authRepository, type OAuthProfile } from "./auth.repository";
import {
  OTP_LENGTH,
  OTP_TTL_MS,
  RESET_TOKEN_TTL_MS,
} from "./auth.constants";
import { sendVerificationEmail } from "@/helpers/sendVerificationEmail";
import { sendPasswordResetEmail } from "@/helpers/sendPasswordResetEmail";

export type AuthServiceResult<T = unknown> = {
  success: boolean;
  message: string;
  status: number;
  data?: T;
};

function generateOtp(): string {
  const max = 10 ** OTP_LENGTH;
  const value = crypto.randomInt(0, max);
  return value.toString().padStart(OTP_LENGTH, "0");
}

export function hashResetToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export const authService = {
  async registerUser(input: {
    username: string;
    email: string;
    password: string;
  }): Promise<AuthServiceResult> {
    const email = input.email.toLowerCase().trim();
    const username = input.username.trim();

    const [existingByEmail, existingByUsername] = await Promise.all([
      authRepository.findByEmail(email),
      authRepository.findByUsername(username),
    ]);

    if (
      existingByUsername &&
      existingByUsername.email.toLowerCase() !== email
    ) {
      return {
        success: false,
        status: 409,
        message: "This username is already taken",
      };
    }

    if (existingByEmail?.isVerified) {
      return {
        success: false,
        status: 409,
        message: "User already exists with this email",
      };
    }

    const hashedPassword = await bcrypt.hash(input.password, 10);
    const verifyCode = generateOtp();
    const verifyCodeExpiry = new Date(Date.now() + OTP_TTL_MS);

    if (existingByEmail) {
      await authRepository.updatePendingVerification(
        existingByEmail._id.toString(),
        { hashedPassword, verifyCode, verifyCodeExpiry }
      );
    } else {
      await authRepository.createCredentialUser({
        username,
        email,
        hashedPassword,
        verifyCode,
        verifyCodeExpiry,
      });
    }

    const emailResponse = await sendVerificationEmail(
      email,
      username,
      verifyCode
    );

    if (!emailResponse.success) {
      return {
        success: false,
        status: 500,
        message: emailResponse.message,
      };
    }

    return {
      success: true,
      status: 201,
      message: "User registered successfully. Please verify your email.",
    };
  },

  async verifyEmail(
    username: string,
    code: string
  ): Promise<AuthServiceResult> {
    const user = await authRepository.findByUsername(username);
    if (!user) {
      return { success: false, status: 404, message: "User not found" };
    }

    if (user.isVerified) {
      return {
        success: true,
        status: 200,
        message: "Account is already verified",
      };
    }

    if (!user.verifyCodeExpiry || new Date(user.verifyCodeExpiry) <= new Date()) {
      return {
        success: false,
        status: 400,
        message: "Verification code has expired. Please sign up again.",
      };
    }

    if (user.verifyCode !== code) {
      return {
        success: false,
        status: 400,
        message: "Incorrect verification code",
      };
    }

    await authRepository.markEmailVerified(user._id.toString());

    return {
      success: true,
      status: 200,
      message: "Account verified successfully",
    };
  },

  async authenticateWithCredentials(
    identifier: string,
    password: string
  ): Promise<AuthServiceResult> {
    const user = await authRepository.findByIdentifier(identifier);

    if (!user || !user.password) {
      // Generic message to avoid leaking which part of the credentials failed
      // or whether the account exists at all.
      return {
        success: false,
        status: 401,
        message: "Invalid email/username or password",
      };
    }

    if (!user.isVerified) {
      return {
        success: false,
        status: 403,
        message: "Please verify your email before signing in",
      };
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return {
        success: false,
        status: 401,
        message: "Invalid email/username or password",
      };
    }

    await authRepository.touchLastLogin(user._id.toString());

    return {
      success: true,
      status: 200,
      message: "Authenticated",
      data: user,
    };
  },

  async requestPasswordReset(emailInput: string): Promise<AuthServiceResult> {
    const email = emailInput.toLowerCase().trim();
    const user = await authRepository.findByEmail(email);

    // Always return a generic response to prevent account enumeration.
    const genericResponse: AuthServiceResult = {
      success: true,
      status: 200,
      message:
        "If an account exists for this email, a password reset link has been sent.",
    };

    if (!user) {
      return genericResponse;
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = hashResetToken(rawToken);
    const expiry = new Date(Date.now() + RESET_TOKEN_TTL_MS);

    await authRepository.setResetToken(
      user._id.toString(),
      hashedToken,
      expiry
    );

    const resetUrl = `${env.appUrl}/reset-password?token=${rawToken}&email=${encodeURIComponent(
      email
    )}`;

    const emailResponse = await sendPasswordResetEmail(
      email,
      user.username,
      resetUrl
    );

    if (!emailResponse.success && env.isProduction) {
      return {
        success: false,
        status: 500,
        message: "Could not send password reset email. Please try again later.",
      };
    }

    return genericResponse;
  },

  async resetPassword(input: {
    token: string;
    email: string;
    password: string;
  }): Promise<AuthServiceResult> {
    const hashedToken = hashResetToken(input.token);
    const user = await authRepository.findByValidResetToken(hashedToken);

    if (!user) {
      return {
        success: false,
        status: 400,
        message: "Reset link is invalid or has expired",
      };
    }

    if (user.email.toLowerCase() !== input.email.toLowerCase().trim()) {
      return {
        success: false,
        status: 400,
        message: "Reset link does not match this account",
      };
    }

    const hashedPassword = await bcrypt.hash(input.password, 10);
    await authRepository.updatePassword(user._id.toString(), hashedPassword);

    return {
      success: true,
      status: 200,
      message:
        "Password updated successfully. You can now sign in with your new password.",
    };
  },

  async checkUsernameAvailability(
    username: string
  ): Promise<AuthServiceResult> {
    const taken = await authRepository.isUsernameTaken(username);
    if (taken) {
      return {
        success: false,
        status: 409,
        message: "Username is already taken",
      };
    }
    return { success: true, status: 200, message: "Username is unique" };
  },

  async ensureOAuthUser(profile: OAuthProfile) {
    return authRepository.findOrCreateOAuthUser(profile);
  },
};
