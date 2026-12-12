// Bug 2: the Windows launcher and `npm run dev` must not expose client data to
// other machines on the same Wi-Fi. Next.js listens on every network
// interface unless told otherwise, so every server command must bind to
// 127.0.0.1, and the launcher must run a production build, not `next dev`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
const launcher = readFileSync(path.join(root, "Start Project Ledger.bat"), "utf8");

test("npm run dev and npm start listen on 127.0.0.1 only", () => {
  assert.match(pkg.scripts.dev, /^next dev\b.*(-H|--hostname) 127\.0\.0\.1/);
  assert.match(pkg.scripts.start, /^next start\b.*(-H|--hostname) 127\.0\.0\.1/);
});

test("the Windows launcher runs a production build, not the dev server", () => {
  const commands = launcher
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => !/^(rem|::)/i.test(line));
  assert.ok(!commands.some((line) => /npm run dev|next dev/.test(line)), "launcher still starts next dev");
  assert.ok(commands.some((line) => /npm run build/.test(line)), "launcher never builds");
  assert.ok(commands.some((line) => /call npm (run )?start/.test(line)), "launcher never starts the build");
  assert.ok(!launcher.includes("http://localhost:3000"), "launcher should open 127.0.0.1, which the server binds to");
});
