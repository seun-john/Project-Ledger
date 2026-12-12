// Creates prisma/prod.db: an empty database with the current schema and no
// client records. electron-builder copies it into the installer, and the
// desktop app copies it to the user's data folder on first run. Default
// stages and settings are created by the app itself on first use.
//
// Runs Prisma's CLI with the current Node binary (no shell), so it behaves the
// same on Windows, macOS and Linux.
import { spawnSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const template = path.join(root, "prisma", "prod.db");
const require = createRequire(import.meta.url);

// Start from nothing so no earlier test data can leak into the installer.
for (const file of [template, `${template}-journal`]) {
  if (existsSync(file)) rmSync(file);
}

const prismaCli = require.resolve("prisma/build/index.js");
const result = spawnSync(process.execPath, [prismaCli, "db", "push", "--skip-generate"], {
  cwd: root,
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: "file:./prod.db" },
});

if (result.status !== 0 || !existsSync(template)) {
  console.error("Could not create the starter database at prisma/prod.db.");
  process.exit(result.status || 1);
}
console.log("Created the empty starter database at prisma/prod.db.");
