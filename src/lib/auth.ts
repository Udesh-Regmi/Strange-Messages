import { getServerSession } from "next-auth";
import { authOptions } from "@/modules/auth/auth.options";

/**
 * Shared auth helpers. `authOptions` is re-exported from the auth module so
 * every route uses the same providers, secret and callbacks.
 */
export { authOptions };

export const getCurrentSession = async () => {
  return getServerSession(authOptions);
};

export const isAuthenticated = async (): Promise<boolean> => {
  const session = await getCurrentSession();
  return Boolean(session);
};
