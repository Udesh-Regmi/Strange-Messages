/**
 * Backwards-compatible database module.
 *
 * Existing code imports `connectToDatabase` from `@/lib/db`. Both helpers now
 * resolve to the single cached connection in `@/lib/database`.
 */
import { connectToDatabase } from "@/lib/database";

export { connectToDatabase };
export default connectToDatabase;
