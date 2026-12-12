// Bug 4: the Electron installer must never ship the real client database or
// .env, and it must include the empty starter database the app copies on
// first run.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
const gitignore = readFileSync(path.join(root, ".gitignore"), "utf8").split(/\r?\n/);

test("the installer excludes every local database and the .env file", () => {
  const files: string[] = pkg.build.files;
  for (const pattern of ["!prisma/*.db", "!prisma/*.db-journal", "!.env", "!.env*.local"]) {
    assert.ok(files.includes(pattern), `build.files is missing ${pattern}`);
  }
});

test("git ignores the local databases and .env", () => {
  for (const pattern of ["prisma/*.db", "prisma/*.db-journal", ".env"]) {
    assert.ok(gitignore.includes(pattern), `.gitignore is missing ${pattern}`);
  }
});

test("electron:build creates the empty starter database before packaging", () => {
  const script: string = pkg.scripts["electron:build"];
  const steps = script.split("&&").map((s) => s.trim());
  const templateStep = steps.findIndex((s) => s === "npm run electron:template-db");
  assert.ok(templateStep >= 0, "electron:build never creates prisma/prod.db");
  assert.ok(templateStep < steps.indexOf("electron-builder"), "the template must exist before electron-builder runs");
  assert.ok(existsSync(path.join(root, "scripts", "make-template-db.mjs")));
  assert.match(pkg.scripts["electron:template-db"], /scripts\/make-template-db\.mjs/);
});

test("the template script writes prod.db, never dev.db", () => {
  const source = readFileSync(path.join(root, "scripts", "make-template-db.mjs"), "utf8");
  assert.match(source, /file:\.\/prod\.db/);
  assert.doesNotMatch(source, /dev\.db/);
  assert.doesNotMatch(source, /shell:\s*true/);
});
