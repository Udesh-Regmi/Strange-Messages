/** Runs once at server startup: validate env (fail fast when misconfigured). */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { validateEnv } = await import("@/env");
    validateEnv();
  }
}
