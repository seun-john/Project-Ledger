// Bug 6: changing the currency's minor units rounded each amount on its own,
// so a project paid in full (1000.00 = 333.33 + 333.33 + 333.34) became
// "owing 1" after 100 -> 1, and stayed owing after switching back.
// Bug 7: amounts above the 32-bit database limit (about 21.5 million at 100
// minor units) failed with "Something went wrong".
import { test } from "node:test";
import assert from "node:assert/strict";
import { planRescale, RescaleError } from "@/lib/rescale";
import { AmountTooLargeError, MAX_STORABLE_MINOR, toStorableMinor } from "@/lib/money";
import { computeBalanceMinor, computePaymentStatus } from "@/lib/compute";
import { NAIRA } from "./helpers";

test("a lossy rescale is refused and nothing changes", () => {
  const fee = 100000;
  const payments = [33333, 33333, 33334];
  assert.throws(
    () => planRescale({ fees: [fee], payments }, 100, 1, "₦"),
    (error: unknown) => {
      assert.ok(error instanceof RescaleError);
      assert.match(error.message, /3 saved amounts/);
      assert.match(error.message, /₦333\.33/);
      return true;
    },
  );
});

test("the paid-in-full project stays paid in full when the rescale is exact", () => {
  const plan = planRescale({ fees: [100000], payments: [50000, 50000] }, 100, 1, "₦");
  assert.deepEqual(plan, { fees: [1000], payments: [500, 500] });
  const paid = plan.payments.reduce((a, b) => a + b, 0);
  assert.equal(computeBalanceMinor(plan.fees[0], paid), 0);
  assert.equal(computePaymentStatus(plan.fees[0], paid), "Paid in full");
});

test("increasing the minor units is always exact and reversible", () => {
  const up = planRescale({ fees: [100000], payments: [33333, 33333, 33334] }, 100, 1000, "₦");
  assert.deepEqual(up, { fees: [1000000], payments: [333330, 333330, 333340] });
  const back = planRescale(up, 1000, 100, "₦");
  assert.deepEqual(back, { fees: [100000], payments: [33333, 33333, 33334] });
});

test("a rescale that would push an amount past the storage limit is refused", () => {
  assert.throws(() => planRescale({ fees: [2_000_000_000], payments: [] }, 100, 1000, "₦"), RescaleError);
});

test("amounts above the storage limit get a clear message, not a server error", () => {
  assert.equal(MAX_STORABLE_MINOR, 2_147_483_647);
  assert.equal(toStorableMinor(21_474_836.47, NAIRA), 2_147_483_647);
  assert.throws(
    () => toStorableMinor(25_000_000, NAIRA),
    (error: unknown) => {
      assert.ok(error instanceof AmountTooLargeError);
      assert.match(error.message, /₦21,474,836\.47/);
      return true;
    },
  );
});
