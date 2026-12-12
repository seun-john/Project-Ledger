// Bug 4 (missing template database) and bug 5 (no backup before an upgrade)
// in the desktop app's start-up step.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtempSync, writeFileSync, readFileSync, existsSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const require = createRequire(import.meta.url);
const { prepareDatabase, KEEP_DAILY_BACKUPS } = require("../electron/database.js");

function sandbox(t) {
  const dir = mkdtempSync(path.join(tmpdir(), "ledger-db-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return { userDataPath: path.join(dir, "userData"), template: path.join(dir, "prod.db") };
}

test("refuses to start when the template database is missing", (t) => {
  const { userDataPath, template } = sandbox(t);
  const result = prepareDatabase({ userDataPath, templatePaths: [template], appVersion: "1.0.0" });
  assert.equal(result.ok, false);
  assert.match(result.error, /starter database is missing/);
  assert.equal(existsSync(path.join(userDataPath, "database.sqlite")), false);
});

test("first run copies the template", (t) => {
  const { userDataPath, template } = sandbox(t);
  writeFileSync(template, "TEMPLATE");
  const result = prepareDatabase({ userDataPath, templatePaths: [template], appVersion: "1.0.0" });
  assert.equal(result.ok, true);
  assert.equal(readFileSync(result.dbPath, "utf8"), "TEMPLATE");
});

test("an existing database is never overwritten and is backed up daily and before upgrades", (t) => {
  const { userDataPath, template } = sandbox(t);
  writeFileSync(template, "TEMPLATE");
  prepareDatabase({ userDataPath, templatePaths: [template], appVersion: "1.0.0", now: new Date("2026-12-10T08:00:00Z") });
  const dbPath = path.join(userDataPath, "database.sqlite");
  writeFileSync(dbPath, "REAL CLIENT DATA");

  const result = prepareDatabase({
    userDataPath,
    templatePaths: [template],
    appVersion: "1.1.0",
    now: new Date("2026-12-11T08:00:00Z"),
  });

  assert.equal(readFileSync(dbPath, "utf8"), "REAL CLIENT DATA");
  const backupDir = path.join(userDataPath, "backups");
  const names = readdirSync(backupDir).sort();
  assert.deepEqual(names, ["before-upgrade-from-1.0.0-2026-12-11.sqlite", "database-2026-12-11.sqlite"]);
  for (const name of names) assert.equal(readFileSync(path.join(backupDir, name), "utf8"), "REAL CLIENT DATA");
  assert.equal(result.backups.length, 2);
});

test("keeps only the most recent daily backups", (t) => {
  const { userDataPath, template } = sandbox(t);
  writeFileSync(template, "TEMPLATE");
  for (let day = 1; day <= KEEP_DAILY_BACKUPS + 5; day += 1) {
    const now = new Date(Date.UTC(2026, 10, day, 9));
    prepareDatabase({ userDataPath, templatePaths: [template], appVersion: "1.0.0", now });
  }
  const daily = readdirSync(path.join(userDataPath, "backups")).filter((n) => n.startsWith("database-"));
  assert.equal(daily.length, KEEP_DAILY_BACKUPS);
  assert.ok(!daily.includes("database-2026-11-02.sqlite"));
});
