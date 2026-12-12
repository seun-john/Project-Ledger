// Bug 1: the "Outstanding balance" card must include money still owed on
// completed projects (clients often pay the balance after the defence).
import { test } from "node:test";
import assert from "node:assert/strict";
import { computeMetrics } from "@/lib/metrics";
import { NAIRA, project } from "./helpers";

test("outstanding balance includes money owed on completed projects", () => {
  const thesis = project({
    id: "thesis",
    status: "Completed",
    totalFeeMinor: 30000000,
    amountPaidMinor: 15000000,
    balanceMinor: 15000000,
  });
  const active = project({ id: "active", totalFeeMinor: 10000000, balanceMinor: 4000000 });

  const metrics = computeMetrics([thesis, active], NAIRA, new Date(2026, 11, 11));

  assert.equal(metrics.outstandingBalanceMinor, 19000000);
  assert.equal(metrics.outstandingBalanceFmt, "₦190,000.00");
  assert.equal(metrics.owedOnCompletedMinor, 15000000);
  assert.equal(metrics.owedOnCompletedFmt, "₦150,000.00");
  // Counts stay about active work only.
  assert.equal(metrics.activeProjects, 1);
});

test("an overpaid project does not cancel out another client's debt", () => {
  const overpaid = project({ id: "a", balanceMinor: -500000, isOverpaid: true });
  const owing = project({ id: "b", status: "Completed", balanceMinor: 200000 });
  const metrics = computeMetrics([overpaid, owing], NAIRA);
  assert.equal(metrics.outstandingBalanceMinor, 200000);
});

test("overdue and due-this-week ignore completed projects", () => {
  const now = new Date(2026, 11, 11);
  const done = project({ id: "done", status: "Completed", nextDeadline: "2026-12-12" });
  const late = project({ id: "late", status: "Overdue", nextDeadline: "2026-12-01" });
  const soon = project({ id: "soon", status: "At risk", nextDeadline: "2026-12-13" });
  const metrics = computeMetrics([done, late, soon], NAIRA, now);
  assert.equal(metrics.overdue, 1);
  assert.equal(metrics.dueThisWeek, 1);
});
