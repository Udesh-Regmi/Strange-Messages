// src/model/User.ts

import mongoose, { Document, Schema, Types } from "mongoose";

export type AuthProvider = "credentials" | "google" | "github";

export interface Message extends Document {
  content: string;
  createdAt: Date;
}

export interface Friends extends Document {
  username: string;
  friendsFrom: Date;
}

export interface Connection {
  userId?: Types.ObjectId;
  username: string;
  status: "pending" | "accepted" | "blocked";
  createdAt: Date;
}

export interface User extends Document {
  name?: string;
  image?: string;
  username: string;
  email: string;
  password?: string;
  provider: AuthProvider;
  providerAccountId?: string;
  verifyCode?: string;
  verifyCodeExpiry?: Date;
  isVerified: boolean;
  emailVerifiedAt?: Date;
  isAcceptingMessages: boolean;
  messages: Message[];
  connections: Connection[];
  resetToken?: string;
  resetTokenExpiry?: Date;
  lastLoginAt?: Date;
  /** Set once the user confirms they are 18+ for social features (Phase 3 age gate). */
  ageConfirmedAt?: Date;
  role: "user" | "admin";
  /** Set by moderators via /admin/reports; banned users cannot sign in. */
  bannedAt?: Date;
  /** Ask Anonymously (Phase 7): owner can turn the question box off. */
  allowAnonQuestions: boolean;
  /** Ask Anonymously: when true, only signed-in users may ask this person. */
  anonRequireLogin: boolean;
  /** Phase 8: who may send this user a connection request. */
  connectionRequestPolicy: "everyone" | "shared" | "nobody";
  notificationPrefs?: Partial<Record<"questions" | "replies" | "connections", boolean>>;
  /** Intro/tour seen flags (Phase 5). Stored as a string list, never personal data. */
  seenFlags?: string[];
  createdAt: Date;
  updatedAt: Date;
}

const MessageSchema: Schema<Message> = new Schema({
  content: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    required: true,
    default: Date.now,
  },
});

const ConnectionSchema: Schema<Connection> = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    username: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "blocked"],
      default: "pending",
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const UserSchema: Schema<User> = new Schema(
  {
    name: {
      type: String,
      trim: true,
    },
    image: {
      type: String,
    },
    username: {
      type: String,
      required: [true, "Username is required"],
      trim: true,
      unique: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i,
        "Please use a valid Email Address",
      ],
    },
    password: {
      // Optional so OAuth-only accounts can exist without a password.
      // Plaintext strength is validated before hashing (see auth.schemas.ts);
      // never apply password-format rules to the stored bcrypt hash.
      type: String,
      required: false,
    },
    provider: {
      type: String,
      enum: ["credentials", "google", "github"],
      default: "credentials",
    },
    providerAccountId: {
      type: String,
    },
    verifyCode: {
      type: String,
      required: false,
    },
    verifyCodeExpiry: {
      type: Date,
      required: false,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    emailVerifiedAt: {
      type: Date,
    },
    isAcceptingMessages: {
      type: Boolean,
      default: true,
    },
    messages: [MessageSchema],
    connections: {
      type: [ConnectionSchema],
      default: [],
    },
    resetToken: {
      type: String,
    },
    resetTokenExpiry: {
      type: Date,
    },
    lastLoginAt: {
      type: Date,
    },
    ageConfirmedAt: {
      type: Date,
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    bannedAt: {
      type: Date,
    },
    allowAnonQuestions: {
      type: Boolean,
      default: true,
    },
    anonRequireLogin: {
      type: Boolean,
      default: false,
    },
    connectionRequestPolicy: {
      type: String,
      enum: ["everyone", "shared", "nobody"],
      default: "everyone",
    },
    notificationPrefs: {
      type: Schema.Types.Mixed,
      default: {},
    },
    seenFlags: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

const UserModel =
  (mongoose.models.User as mongoose.Model<User>) ||
  mongoose.model<User>("User", UserSchema);

export default UserModel;
