import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";

import { env, isGoogleOAuthEnabled } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";
import { authService } from "./auth.service";
import { authRepository } from "./auth.repository";
import {
  RATE_LIMITS,
  SESSION_MAX_AGE_SECONDS,
} from "./auth.constants";

// NextAuth warns (and builds wrong callback URLs) when NEXTAUTH_URL is unset.
// Fall back to the resolved app URL so local development and Vercel both work.
if (!process.env.NEXTAUTH_URL) {
  process.env.NEXTAUTH_URL = env.appUrl;
}

/**
 * Single source of truth for NextAuth configuration.
 *
 * The legacy paths `src/app/api/auth/[...nextauth]/options.ts` and
 * `src/lib/auth.ts` re-export this object so every route shares the same
 * providers, secret and callbacks.
 */
export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      id: "credentials",
      name: "Credentials",
      credentials: {
        identifier: { label: "Email or username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        if (!credentials?.identifier || !credentials?.password) {
          return null;
        }

        const identifier = credentials.identifier.trim().toLowerCase();
        const forwarded = req?.headers?.["x-forwarded-for"];
        const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded)
          ?.split(",")[0]
          ?.trim();

        const checks = [
          rateLimit({
            key: `signin:id:${identifier}`,
            limit: RATE_LIMITS.signIn.limit,
            windowSeconds: RATE_LIMITS.signIn.windowSeconds,
          }),
        ];

        if (ip && ip !== "unknown") {
          checks.push(
            rateLimit({
              key: `signin:ip:${ip}`,
              limit: 20,
              windowSeconds: RATE_LIMITS.signIn.windowSeconds,
            })
          );
        }

        const limits = await Promise.all(checks);
        if (limits.some((limit) => !limit.success)) {
          throw new Error(
            "Too many sign-in attempts. Please wait a minute and try again."
          );
        }

        const result = await authService.authenticateWithCredentials(
          identifier,
          credentials.password
        );

        if (!result.success || !result.data) {
          throw new Error(result.message);
        }

        const user = result.data as {
          _id: { toString(): string };
          email: string;
          name?: string;
          image?: string;
          username: string;
          isVerified: boolean;
          isAcceptingMessages: boolean;
          ageConfirmedAt?: Date | null;
          role?: string;
          bannedAt?: Date | null;
        };

        if (user.bannedAt) {
          throw new Error("This account has been suspended. Please contact support.");
        }

        return {
          id: user._id.toString(),
          _id: user._id.toString(),
          email: user.email,
          name: user.name ?? user.username,
          image: user.image,
          username: user.username,
          isVerified: user.isVerified,
          isAcceptingMessages: user.isAcceptingMessages,
          ageConfirmedAt: user.ageConfirmedAt?.toISOString() ?? null,
          role: user.role ?? "user",
          bannedAt: (user.bannedAt as Date | null | undefined)?.toISOString() ?? null,
        };
      },
    }),

    ...(isGoogleOAuthEnabled()
      ? [
          GoogleProvider({
            clientId: env.google.clientId!,
            clientSecret: env.google.clientSecret!,
            allowDangerousEmailAccountLinking: true,
          }),
        ]
      : []),

  ],

  callbacks: {
    async signIn({ user, account }) {
      if (!account || account.provider === "credentials") {
        return true;
      }

      if (!user.email) {
        console.error("[auth] OAuth provider did not return an email address");
        return false;
      }

      try {
        await authService.ensureOAuthUser({
          email: user.email,
          name: user.name ?? undefined,
          image: user.image ?? undefined,
          provider: account.provider as "google",
          providerAccountId: account.providerAccountId,
        });
        return true;
      } catch (error) {
        console.error("[auth] failed to provision OAuth user:", error);
        return false;
      }
    },

    async jwt({ token, user, account, trigger }) {
      // First sign-in: hydrate our custom claims from MongoDB.
      if (user) {
        if (account && account.provider !== "credentials") {
          const email = token.email ?? user.email;
          const dbUser = email
            ? await authRepository.findByEmail(email)
            : null;

          if (dbUser) {
            token._id = dbUser._id.toString();
            token.username = dbUser.username;
            token.isVerified = dbUser.isVerified;
            token.isAcceptingMessages = dbUser.isAcceptingMessages;
            token.ageConfirmedAt = dbUser.ageConfirmedAt?.toISOString() ?? null;
            token.role = dbUser.role ?? "user";
            token.bannedAt = dbUser.bannedAt?.toISOString() ?? null;
            token.name = dbUser.name ?? dbUser.username;
            token.picture = dbUser.image ?? token.picture;
          }
        } else {
          token._id = user._id?.toString() ?? user.id;
          token.username = user.username;
          token.isVerified = user.isVerified;
          token.isAcceptingMessages = user.isAcceptingMessages;
          token.ageConfirmedAt = user.ageConfirmedAt ?? null;
          token.role = user.role ?? "user";
          token.bannedAt = user.bannedAt ?? null;
          token.name = user.name ?? user.username;
        }
      }

      // Recover custom claims for sessions issued before the fields existed.
      if (!token._id && token.email) {
        const dbUser = await authRepository.findByEmail(token.email);
        if (dbUser) {
          token._id = dbUser._id.toString();
          token.username = dbUser.username;
          token.isVerified = dbUser.isVerified;
          token.isAcceptingMessages = dbUser.isAcceptingMessages;
          token.ageConfirmedAt = dbUser.ageConfirmedAt?.toISOString() ?? null;
          token.role = dbUser.role ?? "user";
          token.bannedAt = dbUser.bannedAt?.toISOString() ?? null;
          token.name = dbUser.name ?? dbUser.username;
        }
      }

      // Client called update() (e.g. after age confirmation): refresh safety claims.
      if (trigger === "update" && token._id) {
        const dbUser = await authRepository.findById(token._id);
        if (dbUser) {
          token.ageConfirmedAt = dbUser.ageConfirmedAt?.toISOString() ?? null;
          token.role = dbUser.role ?? "user";
          token.bannedAt = dbUser.bannedAt?.toISOString() ?? null;
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user._id = token._id;
        session.user.username = token.username;
        session.user.isVerified = token.isVerified;
        session.user.isAcceptingMessages = token.isAcceptingMessages;
        session.user.ageConfirmedAt = token.ageConfirmedAt ?? null;
        session.user.role = token.role ?? "user";
        session.user.bannedAt = token.bannedAt ?? null;
        if (token.email) session.user.email = token.email;
        if (token.name) session.user.name = token.name;
        if (token.picture) session.user.image = token.picture;
      }
      return session;
    },

    async redirect({ url, baseUrl }) {
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      try {
        const parsed = new URL(url);
        if (parsed.origin === baseUrl) return url;
      } catch {
        // fall through to baseUrl
      }
      return baseUrl;
    },
  },

  pages: {
    signIn: "/sign-in",
    error: "/sign-in",
  },

  session: {
    strategy: "jwt",
    maxAge: SESSION_MAX_AGE_SECONDS,
    updateAge: 24 * 60 * 60, // refresh the session at most once per day
  },

  jwt: {
    maxAge: SESSION_MAX_AGE_SECONDS,
  },

  useSecureCookies: env.isProduction,
  cookies: {
    sessionToken: {
      name: env.isProduction
        ? "__Secure-next-auth.session-token"
        : "next-auth.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: env.isProduction,
      },
    },
  },
  secret: env.nextAuthSecret,
  debug: false,
};
