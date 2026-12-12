import { connectToDatabase } from "@/lib/database";

/**
 * Backwards-compatible database helper.
 *
 * Kept for existing imports (`@/lib/dbConnect`). New code should import
 * `connectToDatabase` from `@/lib/database`.
 */
async function dbConnect(): Promise<void> {
  await connectToDatabase();
}

export default dbConnect;
