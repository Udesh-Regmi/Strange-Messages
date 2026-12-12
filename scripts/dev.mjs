#!/usr/bin/env node
/**
 * Dev server wrapper — fixes two problems on slow disks:
 *
 * 1. "Slow filesystem detected" for .next/dev: Turbopack's persistent cache
 *    is thousands of small files. On an HDD the benchmark fails and compiles
 *    crawl. On Linux we bind-mount a tmpfs folder over .next (via a user
 *    namespace, no sudo), so files stay fast while paths remain in-project.
 *    A plain symlink to /tmp does NOT work on Next 16.5: Turbopack cannot
 *    resolve its hashed external modules from outside the project root.
 * 2. Turbopack panic "task is missing in memory or persistent storage":
 *    a stale .next/dev cache from a killed dev server references tasks that
 *    were never persisted. We start from an empty tmpfs target each run, so
 *    no stale cache can survive.
 *
 * Opt out:  NEXT_DEV_TMPFS=0 npm run dev
 * Webpack:  npm run dev:webpack   (skips Turbopack and the bind mount)
 *
 * Production builds are unaffected: `next build` never runs this script.
 */
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
const args = process.argv.slice(2);
const useWebpack = args.includes("--webpack");
const wantTmpfs =
  process.platform === "linux" &&
  process.env.NEXT_DEV_TMPFS !== "0" &&
  !useWebpack;

function shQuote(value) {
  return `'${String(value).replace(/'/g, `'\\''`)}'`;
}

function namespaceAvailable() {
  const probe = spawnSync("unshare", ["-rm", "true"], { stdio: "ignore" });
  return probe.status === 0;
}

let child;
if (wantTmpfs && namespaceAvailable()) {
  const hash = createHash("md5").update(root).digest("hex").slice(0, 8);
  const target = process.env.NEXT_DEV_DIR ?? `/tmp/anonymous-message-next-${hash}`;
  const nextDir = path.join(root, ".next");
  fs.mkdirSync(nextDir, { recursive: true });
  fs.mkdirSync(target, { recursive: true });
  // Fresh tmpfs target every run: guarantees no stale Turbopack cache.
  for (const entry of fs.readdirSync(target)) {
    fs.rmSync(path.join(target, entry), { recursive: true, force: true });
  }
  console.log(`[dev] .next bind-mounted to tmpfs ${target} (NEXT_DEV_TMPFS=0 disables)`);
  const inner = [
    `mount --bind ${shQuote(target)} ${shQuote(nextDir)}`,
    `exec ${shQuote(process.execPath)} ${shQuote(nextBin)} dev ${args.map(shQuote).join(" ")}`,
  ].join(" && ");
  child = spawn("unshare", ["-rm", "sh", "-c", inner], {
    cwd: root,
    stdio: "inherit",
    env: process.env,
  });
} else {
  if (wantTmpfs) {
    console.warn("[dev] user namespaces unavailable — running plain `next dev`.");
    console.warn("[dev] If Turbopack panics, run `npm run dev:clean` then retry.");
  }
  child = spawn(process.execPath, [nextBin, "dev", ...args], {
    cwd: root,
    stdio: "inherit",
    env: process.env,
  });
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 0);
});
