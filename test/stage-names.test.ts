// Bug 9: the database's unique stage-name rule never fires (owner is always
// null and SQLite treats each null as different), so two stages could both be
// called "In progress".
import { test } from "node:test";
import assert from "node:assert/strict";
import { findDuplicateStageName } from "@/lib/stage-names";

test("duplicate stage names are found regardless of case and spacing", () => {
  assert.equal(findDuplicateStageName(["Proposal", "In progress", " in Progress "]), "in Progress");
});

test("distinct names pass", () => {
  assert.equal(findDuplicateStageName(["Proposal", "In progress", "Completed"]), null);
});
