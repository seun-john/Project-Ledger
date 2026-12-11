// Baseline checks for the pure money and status helpers the whole app relies on.
import { test } from "node:test";
import assert from "node:assert/strict";
import { formatMoney, toMinor } from "@/lib/money";
import {
  computeAmountPaidMinor,
  computeBalanceMinor,
  computeHealthStatus,
  computePaidPercent,
  computePaymentStatus,
} from "@/lib/compute";
import { daysUntil, parseDateOnly, toDateInputValue } from "@/lib/dates";
import { NAIRA } from "./helpers";

test("toMinor stores exact integer minor units", () => {
  assert.equal(toMinor(1500.5, NAIRA), 150050);
  assert.equal(toMinor(0.1 + 0.2, NAIRA), 30);
});

test("formatMoney shows the currency symbol and decimals", () => {
  assert.equal(formatMoney(15000000, NAIRA), "₦150,000.00");
  assert.equal(formatMoney(-100, NAIRA), "-₦1.00");
});

test("payment status and balance come from the payment log", () => {
  const paid = computeAmountPaidMinor([{ amountMinor: 33333 }, { amountMinor: 33333 }, { amountMinor: 33334 }]);
  assert.equal(paid, 100000);
  assert.equal(computeBalanceMinor(100000, paid), 0);
  assert.equal(computePaymentStatus(100000, paid), "Paid in full");
  assert.equal(computePaymentStatus(100000, 50000), "Partial");
  assert.equal(computePaymentStatus(100000, 0), "Not started");
  assert.equal(computePaidPercent(100000, 50000), 50);
});

test("health status: completed is never overdue", () => {
  const now = new Date(2026, 11, 11);
  assert.equal(computeHealthStatus(parseDateOnly("2026-12-01"), true, now), "Completed");
  assert.equal(computeHealthStatus(parseDateOnly("2026-12-01"), false, now), "Overdue");
  assert.equal(computeHealthStatus(parseDateOnly("2026-12-13"), false, now), "At risk");
  assert.equal(computeHealthStatus(null, false, now), "On track");
});

test("date-only values round-trip at UTC midnight", () => {
  assert.equal(toDateInputValue(parseDateOnly("2026-08-10")), "2026-08-10");
  assert.equal(parseDateOnly("not a date"), null);
  assert.equal(daysUntil(parseDateOnly("2026-12-12"), new Date(2026, 11, 11, 23, 30)), 1);
});
