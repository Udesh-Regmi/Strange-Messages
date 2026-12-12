import { getServerSession } from "next-auth";

import { authOptions } from "@/modules/auth/auth.options";
import { isAdminIdentity } from "@/config/safety";

/** Server-only helper: resolves the signed-in user's id (or null). */
export async function getCurrentUserId(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  const id = (session?.user as { _id?: string } | undefined)?._id;
  return id ?? null;
}

export async function getCurrentSession() {
  return getServerSession(authOptions);
}

export async function isCurrentUserAdmin(): Promise<boolean> {
  const session = await getCurrentSession();
  const user = session?.user as
    | { email?: string | null; role?: string | null }
    | undefined;
  return isAdminIdentity(user?.email, user?.role);
}
