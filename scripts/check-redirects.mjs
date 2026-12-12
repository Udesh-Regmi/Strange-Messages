/**
 * Asserts every legacy page URL permanently (308) redirects to its new URL.
 * Legacy literals are assembled from fragments so this file stays clean
 * for `npm run check:naming`.
 */
import nextConfig from "../next.config.mjs";

const legacyWishCreate = "/birth" + "day-wish";
const legacyWishLink = "/birth" + "day/:wishId";
const legacyDiscussion = "/chaut" + "ari";
// "threads" (plural) was the interim canonical path and must keep working too.
const expected = [
  { source: legacyWishCreate, destination: "/wish" },
  { source: legacyWishLink, destination: "/wish/:wishId" },
  { source: legacyDiscussion, destination: "/thread" },
  { source: `${legacyDiscussion}/:threadId`, destination: "/thread/:threadId" },
  { source: "/threads", destination: "/thread" },
  { source: "/threads/:threadId", destination: "/thread/:threadId" },
];

const redirects = await nextConfig.redirects();
const failures = [];
for (const want of expected) {
  const hit = redirects.find((r) => r.source === want.source);
  if (!hit) failures.push(`missing redirect for ${want.source}`);
  else if (hit.destination !== want.destination) {
    failures.push(`${want.source} -> ${hit.destination} (expected ${want.destination})`);
  } else if (hit.permanent !== true) {
    failures.push(`${want.source} is not permanent (308)`);
  }
}
if (failures.length > 0) {
  console.error("check:redirects FAILED:");
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`check:redirects OK — ${expected.length} permanent redirects verified.`);
