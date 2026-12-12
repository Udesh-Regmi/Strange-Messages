import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Load the project font for OG images. Satori cannot render variable fonts,
 * so we bundle a static Inter (the app's sans) via @fontsource/inter.
 * Returns null when unavailable (callers fall back to a serif stack).
 */
export async function loadOgFont(): Promise<Buffer | null> {
  try {
    return await readFile(
      path.join(process.cwd(), "node_modules/@fontsource/inter/files/inter-latin-400-normal.woff"),
    );
  } catch {
    return null;
  }
}

export function ogFonts(data: Buffer | null) {
  return data ? [{ name: "Inter", data, weight: 400 as const }] : undefined;
}
