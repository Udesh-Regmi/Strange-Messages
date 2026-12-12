import { connectToDatabase } from "@/lib/database";
import UserModel, {
  type AuthProvider,
  type User,
} from "@/modules/user/user.model";
import type { HydratedDocument } from "mongoose";

export type OAuthProfile = {
  email: string;
  name?: string;
  image?: string;
  provider: Exclude<AuthProvider, "credentials">;
  providerAccountId?: string;
};

/**
 * Data-access layer for authentication. Keeping Mongo queries here means the
 * service/options layers stay storage agnostic and are easy to test.
 */
export const authRepository = {
  async findByEmail(
    email: string
  ): Promise<HydratedDocument<User> | null> {
    await connectToDatabase();
    return UserModel.findOne({ email: email.toLowerCase().trim() }).exec();
  },

  async findByUsername(
    username: string
  ): Promise<HydratedDocument<User> | null> {
    await connectToDatabase();
    return UserModel.findOne({ username: username.trim() }).exec();
  },

  async findById(id: string): Promise<HydratedDocument<User> | null> {
    await connectToDatabase();
    return UserModel.findById(id).exec();
  },

  async findByIdentifier(
    identifier: string
  ): Promise<HydratedDocument<User> | null> {
    await connectToDatabase();
    const trimmed = identifier.trim();
    return UserModel.findOne({
      $or: [
        { email: trimmed.toLowerCase() },
        { username: trimmed },
      ],
    }).exec();
  },

  async isUsernameTaken(username: string): Promise<boolean> {
    await connectToDatabase();
    const existing = await UserModel.findOne({ username }).select("_id").lean();
    return Boolean(existing);
  },

  async createCredentialUser(input: {
    username: string;
    email: string;
    hashedPassword: string;
    verifyCode: string;
    verifyCodeExpiry: Date;
  }): Promise<HydratedDocument<User>> {
    await connectToDatabase();
    const user = new UserModel({
      username: input.username,
      email: input.email.toLowerCase(),
      password: input.hashedPassword,
      provider: "credentials",
      verifyCode: input.verifyCode,
      verifyCodeExpiry: input.verifyCodeExpiry,
      isVerified: false,
      isAcceptingMessages: true,
      messages: [],
      connections: [],
    });
    return user.save();
  },

  async updatePendingVerification(
    userId: string,
    input: {
      hashedPassword: string;
      verifyCode: string;
      verifyCodeExpiry: Date;
    }
  ): Promise<HydratedDocument<User> | null> {
    await connectToDatabase();
    return UserModel.findByIdAndUpdate(
      userId,
      {
        password: input.hashedPassword,
        verifyCode: input.verifyCode,
        verifyCodeExpiry: input.verifyCodeExpiry,
      },
      { returnDocument: "after" }
    ).exec();
  },

  async markEmailVerified(
    userId: string
  ): Promise<HydratedDocument<User> | null> {
    await connectToDatabase();
    return UserModel.findByIdAndUpdate(
      userId,
      {
        isVerified: true,
        emailVerifiedAt: new Date(),
        $unset: { verifyCode: 1, verifyCodeExpiry: 1 },
      },
      { returnDocument: "after" }
    ).exec();
  },

  async findOrCreateOAuthUser(
    profile: OAuthProfile
  ): Promise<HydratedDocument<User>> {
    await connectToDatabase();
    const email = profile.email.toLowerCase().trim();

    const existing = await UserModel.findOne({ email }).exec();
    if (existing) {
      const updates: Record<string, unknown> = {};
      if (!existing.name && profile.name) updates.name = profile.name;
      if (!existing.image && profile.image) updates.image = profile.image;
      if (!existing.isVerified) {
        updates.isVerified = true;
        updates.emailVerifiedAt = new Date();
      }
      if (!existing.provider || existing.provider === "credentials") {
        // Preserve password-based sign in while recording the linked provider.
        if (!existing.password) {
          updates.provider = profile.provider;
          updates.providerAccountId = profile.providerAccountId;
        }
      }
      if (Object.keys(updates).length > 0) {
        const updated = await UserModel.findByIdAndUpdate(
          existing._id,
          updates,
          { returnDocument: "after" }
        ).exec();
        return updated ?? existing;
      }
      return existing;
    }

    const username = await authRepository.generateUniqueUsername(
      profile.name ?? email.split("@")[0]!
    );

    return UserModel.create({
      username,
      email,
      name: profile.name,
      image: profile.image,
      provider: profile.provider,
      providerAccountId: profile.providerAccountId,
      isVerified: true,
      emailVerifiedAt: new Date(),
      isAcceptingMessages: true,
      messages: [],
      connections: [],
    });
  },

  async generateUniqueUsername(rawBase: string): Promise<string> {
    const base =
      rawBase
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, "")
        .slice(0, 16) || "user";

    let candidate = base;
    let suffix = 0;

    while (await authRepository.isUsernameTaken(candidate)) {
      suffix += 1;
      candidate = `${base.slice(0, 12)}_${Math.floor(
        Math.random() * 9000 + 1000
      )}${suffix > 1 ? suffix : ""}`;
    }

    return candidate;
  },

  async setResetToken(
    userId: string,
    hashedToken: string,
    expiry: Date
  ): Promise<void> {
    await connectToDatabase();
    await UserModel.updateOne(
      { _id: userId },
      { resetToken: hashedToken, resetTokenExpiry: expiry }
    ).exec();
  },

  async findByValidResetToken(
    hashedToken: string
  ): Promise<HydratedDocument<User> | null> {
    await connectToDatabase();
    return UserModel.findOne({
      resetToken: hashedToken,
      resetTokenExpiry: { $gt: new Date() },
    }).exec();
  },

  async updatePassword(
    userId: string,
    hashedPassword: string
  ): Promise<void> {
    await connectToDatabase();
    await UserModel.updateOne(
      { _id: userId },
      {
        password: hashedPassword,
        provider: "credentials",
        $unset: { resetToken: 1, resetTokenExpiry: 1 },
      }
    ).exec();
  },

  async clearResetToken(userId: string): Promise<void> {
    await connectToDatabase();
    await UserModel.updateOne(
      { _id: userId },
      { $unset: { resetToken: 1, resetTokenExpiry: 1 } }
    ).exec();
  },

  async touchLastLogin(userId: string): Promise<void> {
    await connectToDatabase();
    await UserModel.updateOne(
      { _id: userId },
      { lastLoginAt: new Date() }
    ).exec();
  },

  async setAcceptingMessages(
    userId: string,
    acceptMessages: boolean
  ): Promise<HydratedDocument<User> | null> {
    await connectToDatabase();
    return UserModel.findByIdAndUpdate(
      userId,
      { isAcceptingMessages: acceptMessages },
      { returnDocument: "after" }
    ).exec();
  },
};
