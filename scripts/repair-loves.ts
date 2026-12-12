import mongoose from "mongoose";
const { loadEnvConfig } = require("@next/env") as typeof import("@next/env");
loadEnvConfig(process.cwd());
async function main() {
  const { repairLoveCounts } = await import("../src/modules/wish-love/wish-love.service");
  const result = await repairLoveCounts();
  console.log(`[repair:loves] checked ${result.checked} wishes, fixed ${result.fixed}.`);
}
main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(async () => { await mongoose.disconnect().catch(() => undefined); });
