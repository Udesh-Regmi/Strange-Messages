#!/usr/bin/env node
/**
 * Phase A privacy gate: `npm run check:privacy`
 *
 * Fetches /api/feed, every public wish page it links to, and /sitemap.xml,
 * then fails (exit 1) if any forbidden key or test-fixture value appears.
 * Run the app first (`npm run dev` or `npm run start`), optionally seed the
 * fixture wish with `npm run seed`.
 *
 * Base URL: CHECK_PRIVACY_BASE_URL or NEXT_PUBLIC_APP_URL or http://localhost:3000
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

const externalBase = process.env.CHECK_PRIVACY_BASE_URL;
const BASE = (
  externalBase ??
  process.env.NEXT_PUBLIC_APP_URL ??
  process.env.NEXTAUTH_URL ??
  "http://localhost:3000"
).replace(/\/$/, "");

const FORBIDDEN_KEYS = [
  "recipientName",
  "senderName",
  "relationship",
  "ownerId",
  "shareId",
  "wishId",
  "createdBy",
  "email",
  "dateOfBirth",
];

/** Values from the seeded fixture (scripts/seed.ts) that must never leak. */
const FORBIDDEN_VALUES = ["TestRecipientZzqx", "TestSenderZzqx", "privacy-check-fixture"];

const failures = [];

function scanKeys(obj, path, label) {
  if (Array.isArray(obj)) {
    obj.forEach((v, i) => scanKeys(v, `${path}[${i}]`, label));
    return;
  }
  if (obj && typeof obj === "object") {
    for (const [key, value] of Object.entries(obj)) {
      if (FORBIDDEN_KEYS.includes(key)) {
        failures.push(`${label}: forbidden key "${key}" at ${path}`);
      }
      scanKeys(value, `${path}.${key}`, label);
    }
  }
}

function scanText(text, label) {
  for (const needle of FORBIDDEN_VALUES) {
    if (text.includes(needle)) {
      failures.push(`${label}: forbidden value "${needle}" present`);
    }
  }
}

async function getText(pathname) {
  const res = await fetch(`${BASE}${pathname}`);
  if (!res.ok) throw new Error(`${pathname} -> HTTP ${res.status}`);
  return res.text();
}

async function runChecks() {
  console.log(`[check:privacy] base ${BASE}`);

  const feedText = await getText("/api/feed?limit=50");
  scanText(feedText, "feed");
  let feed;
  try {
    feed = JSON.parse(feedText);
  } catch {
    failures.push("feed: response is not JSON");
  }
  if (feed) {
    scanKeys(feed, "$", "feed");
    const wishes = Array.isArray(feed.wishes) ? feed.wishes : [];
    console.log(`[check:privacy] feed returned ${wishes.length} wish(es)`);

    for (const wish of wishes) {
      if (!wish.publicId) {
        failures.push(`feed: wish without publicId: ${JSON.stringify(wish).slice(0, 120)}`);
        continue;
      }
      const html = await getText(`/wishes/${wish.publicId}`);
      scanText(html, `GET /wishes/${wish.publicId}`);
      // Strip Next data payloads noise: relationship names as bare words
      // would only appear if the public page leaked them.
      for (const forbidden of ["\"relationship\"", "recipientName", "createdBy"]) {
        if (html.includes(forbidden)) {
          failures.push(`GET /wishes/${wish.publicId}: contains ${forbidden}`);
        }
      }
    }
  }

  const sitemap = await getText("/sitemap.xml");
  scanText(sitemap, "sitemap");
  if (sitemap.includes("/wish/")) {
    failures.push("sitemap: contains share-link (/wish/) URLs");
  }

  try {
    const savedText = await getText("/api/saved");
    scanText(savedText, "saved-api");
  } catch {
    // 401 for guests is expected; nothing to scan.
  }

  if (failures.length > 0) {
    console.error(`\n[check:privacy] FAILED (${failures.length}):`);
    for (const f of failures) console.error(`  - ${f}`);
    process.exitCode = 1;
    return;
  }
  console.log("[check:privacy] passed — no forbidden keys or values found.");
}

async function reachable(url) {
  try {
    await fetch(url, { signal: AbortSignal.timeout(3000) });
    return true;
  } catch {
    return false;
  }
}

async function main() {
  // When no explicit base URL is configured and nothing is listening,
  // spawn the production build ourselves (used by `npm run verify`).
  if (!externalBase && !(await reachable(`${BASE}/api/health`))) {
    if (!existsSync(".next/BUILD_ID")) {
      console.error("[check:privacy] no build found and app not running. Run `npm run build` first.");
      process.exitCode = 1;
      return;
    }
    const port = process.env.CHECK_PRIVACY_PORT ?? "3101";
    const child = spawn("npx", ["next", "start", "-p", port], {
      env: { ...process.env, APP_ENV: "production" },
      stdio: "ignore",
      detached: true,
    });
    const spawnedBase = `http://127.0.0.1:${port}`;
    const deadline = Date.now() + 90_000;
    let up = false;
    while (Date.now() < deadline) {
      if (await reachable(`${spawnedBase}/api/health`)) { up = true; break; }
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    if (!up) {
      console.error("[check:privacy] spawned server never became ready.");
      try { process.kill(-child.pid, "SIGTERM"); } catch { child.kill("SIGTERM"); }
      process.exitCode = 1;
      return;
    }
    // Point BASE at the spawned server by re-running checks against it.
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (input, init) => {
      const url = typeof input === "string" && input.startsWith(BASE) ? spawnedBase + input.slice(BASE.length) : input;
      return originalFetch(url, init);
    };
    try {
      await runChecks();
    } finally {
      globalThis.fetch = originalFetch;
      try { process.kill(-child.pid, "SIGTERM"); } catch { child.kill("SIGTERM"); }
    }
    return;
  }
  await runChecks();
}

main().catch((error) => {
  console.error(`[check:privacy] error: ${error.message}`);
  console.error("Is the app running? Start it with `npm run dev` (or set CHECK_PRIVACY_BASE_URL).");
  process.exitCode = 1;
});
