/**
 * SEO guard: fetches each route from a running build and fails on
 * title/description length, missing canonical, missing/multiple h1,
 * duplicate titles, missing noindex on private routes, or forbidden
 * names on public wish pages.
 *
 * Usage: `npm run check:seo` (spawns `next start` on CHECK_SEO_PORT=3100
 * with APP_ENV=production when CHECK_SEO_BASE_URL is unset).
 * Optional samples: CHECK_SEO_PUBLIC_WISH_ID, CHECK_SEO_THREAD_ID,
 * CHECK_SEO_USERNAME, CHECK_SEO_FORBIDDEN_WORDS (comma-separated).
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const PORT = process.env.CHECK_SEO_PORT ?? "3100";
const externalBase = process.env.CHECK_SEO_BASE_URL?.replace(/\/$/, "");
const base = externalBase ?? `http://127.0.0.1:${PORT}`;

// /thread and /buy-me-coffee sit behind sign-in for guests (existing
// middleware); crawlers are redirected there too, so a 3xx is acceptable
// while their (index-ready) metadata applies to signed-in views.
const indexRoutes = ["/", "/safety", "/help"];
const guestRedirectRoutes = ["/thread", "/buy-me-coffee"];
const privateRoutes = [
  "/feed",
  "/dashboard",
  "/settings",
  "/wish",
  "/connections",
  "/nearby",
  "/inbox",
  "/sign-in",
  "/admin/reports",
  "/onboarding",
  "/notifications",
  "/saved",
  "/vibe-card",
];
if (process.env.CHECK_SEO_PUBLIC_WISH_ID) indexRoutes.push(`/wishes/${process.env.CHECK_SEO_PUBLIC_WISH_ID}`);
if (process.env.CHECK_SEO_THREAD_ID) indexRoutes.push(`/thread/${process.env.CHECK_SEO_THREAD_ID}`);
if (process.env.CHECK_SEO_USERNAME) indexRoutes.push(`/u/${process.env.CHECK_SEO_USERNAME}`);

const forbiddenWords = (process.env.CHECK_SEO_FORBIDDEN_WORDS ?? "")
  .split(",")
  .map((word) => word.trim())
  .filter(Boolean);

const failures = [];
const titles = new Map();

function decodeEntities(text) {
  return text
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#x27;", "'")
    .trim();
}

function metaContent(html, name) {
  const match = html.match(new RegExp(`<meta[^>]+name=["']${name}["'][^>]*content=["']([^"']*)["']`, "i"));
  return match ? decodeEntities(match[1]) : null;
}

async function fetchPage(route) {
  const response = await fetch(`${base}${route}`, { redirect: "manual" });
  const body = response.status === 200 ? await response.text() : "";
  return { status: response.status, location: response.headers.get("location"), body };
}

async function checkRoute(route, { expectIndex }) {
  const { status, location, body } = await fetchPage(route);
  if (status >= 300 && status < 400) {
    // Auth redirect counts as protected for private routes.
    if (!expectIndex) return;
    failures.push(`${route}: unexpected redirect to ${location}`);
    return;
  }
  if (status !== 200) {
    failures.push(`${route}: HTTP ${status}`);
    return;
  }

  const title = decodeEntities(body.match(/<title>([^<]*)<\/title>/i)?.[1] ?? "");
  const description = metaContent(body, "description") ?? "";
  const robots = (metaContent(body, "robots") ?? "").toLowerCase();
  const canonical = /<link[^>]+rel=["']canonical["']/i.test(body);
  const h1Count = (body.match(/<h1[\s>]/gi) ?? []).length;

  if (!title) failures.push(`${route}: missing <title>`);
  else if (title.length < 30 || title.length > 60) {
    failures.push(`${route}: title length ${title.length} outside 30–60: "${title}"`);
  }
  if (description.length < 70 || description.length > 160) {
    failures.push(`${route}: description length ${description.length} outside 70–160`);
  }
  if (!canonical) failures.push(`${route}: missing canonical link`);
  if (h1Count !== 1) failures.push(`${route}: expected exactly one <h1>, found ${h1Count}`);

  if (expectIndex && robots.includes("noindex")) {
    failures.push(`${route}: public page is noindex`);
  }
  if (!expectIndex && !robots.includes("noindex")) {
    failures.push(`${route}: private page missing noindex`);
  }

  if (title) {
    const prior = titles.get(title);
    if (prior) failures.push(`${route}: duplicate title with ${prior}: "${title}"`);
    else titles.set(title, route);
  }

  if (route.startsWith("/wishes/")) {
    const metaOnly = `${title} ${description}`;
    if (/made by/i.test(metaOnly)) failures.push(`${route}: meta leaks sender phrasing`);
    for (const word of forbiddenWords) {
      if (body.toLowerCase().includes(word.toLowerCase())) {
        failures.push(`${route}: forbidden word found in page: ${word}`);
      }
    }
  }
}

async function waitForServer(child) {
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`server exited early with code ${child.exitCode}`);
    try {
      const res = await fetch(base, { redirect: "manual" });
      if (res.status < 500) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("server did not become ready within 90s");
}

let server = null;
try {
  if (!externalBase) {
    if (!existsSync(path.join(ROOT, ".next/BUILD_ID"))) {
      console.error("check:seo: no build found. Run `npm run build` first, or set CHECK_SEO_BASE_URL.");
      process.exit(1);
    }
    server = spawn("npx", ["next", "start", "-p", PORT], {
      cwd: ROOT,
      env: { ...process.env, APP_ENV: "production" },
      stdio: "ignore",
      detached: true,
    });
    await waitForServer(server);
  }

  for (const route of indexRoutes) await checkRoute(route, { expectIndex: true });
  for (const route of guestRedirectRoutes) await checkRoute(route, { expectIndex: false });
  for (const route of privateRoutes) await checkRoute(route, { expectIndex: false });
} catch (error) {
  failures.push(`runner error: ${error instanceof Error ? error.message : String(error)}`);
} finally {
  if (server) try { process.kill(-server.pid, "SIGTERM"); } catch { server.kill("SIGTERM"); }
}

if (failures.length > 0) {
  console.error(`check:seo FAILED (${failures.length}):`);
  for (const failure of failures) console.error(`  ${failure}`);
  process.exit(1);
}
console.log(`check:seo OK — ${indexRoutes.length + guestRedirectRoutes.length + privateRoutes.length} routes checked at ${base}`);
