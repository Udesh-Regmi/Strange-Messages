/**
 * Naming guard: fails if a banned legacy term appears anywhere in
 * src, config, ops, k6, docs, tests, public, scripts, server or emails.
 * The only allowed matches are the redirect rules in next.config.mjs
 * (lines with a `source:`) — see namingScanAllowlist in config/naming.ts.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

import { bannedTerms, namingScanAllowlist } from "../src/config/naming";

const ROOT = process.cwd();
const SCAN_DIRS = ["src", "ops", "k6", "docs", "tests", "public", "scripts", "server", "emails"];
const SCAN_FILES = ["next.config.mjs", "proxy.ts", "README.md", "components.json"];
const SKIP_NAMES = new Set(["package-lock.json", "tsconfig.tsbuildinfo"]);
const SKIP_BINARY_EXT = new Set([
  ".woff", ".woff2", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".pdf", ".zip",
]);

const allowlist = new Set<string>(namingScanAllowlist);
const failures: string[] = [];

function isAllowed(rel: string, line: string): boolean {
  if (allowlist.has(rel)) {
    // next.config may only mention legacy terms on redirect/rewrite rule lines.
    if (rel === "next.config.mjs") return line.includes("source:");
    return true;
  }
  return false;
}

function scanFile(abs: string): void {
  const rel = path.relative(ROOT, abs);
  if (SKIP_NAMES.has(path.basename(abs))) return;
  if (SKIP_BINARY_EXT.has(path.extname(abs).toLowerCase())) return;
  let text: string;
  try {
    text = readFileSync(abs, "utf8");
  } catch {
    return;
  }
  if (text.includes("\u0000")) return;
  const lines = text.split("\n");
  lines.forEach((line, index) => {
    const lower = line.toLowerCase();
    for (const term of bannedTerms) {
      if (lower.includes(term) && !isAllowed(rel, line)) {
        failures.push(`${rel}:${index + 1}: banned term "${term}": ${line.trim().slice(0, 120)}`);
      }
    }
  });
}

function walk(dir: string): void {
  for (const entry of readdirSync(dir)) {
    const abs = path.join(dir, entry);
    const rel = path.relative(ROOT, abs);
    const st = statSync(abs);
    if (st.isDirectory()) {
      if (entry === "node_modules" || entry === ".next" || entry === ".git") continue;
      walk(abs);
    } else {
      const lowerRel = rel.toLowerCase();
      for (const term of bannedTerms) {
        if (lowerRel.includes(term) && !allowlist.has(rel)) {
          failures.push(`${rel}: banned term "${term}" in file path`);
        }
      }
      scanFile(abs);
    }
  }
}

for (const dir of SCAN_DIRS) {
  const abs = path.join(ROOT, dir);
  if (existsSync(abs)) walk(abs);
}
for (const file of SCAN_FILES) {
  const abs = path.join(ROOT, file);
  if (existsSync(abs)) scanFile(abs);
}

if (failures.length > 0) {
  console.error(`check:naming FAILED (${failures.length} match(es)):`);
  for (const failure of failures) console.error(`  ${failure}`);
  process.exit(1);
}
console.log("check:naming OK — no banned legacy terms found.");
