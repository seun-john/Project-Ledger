// Real-use failure: typing "1,500,000" (the usual way to write a Naira fee)
// was rejected by the browser's number box, and the fee form turned anything
// it could not read into 0.
import { test } from "node:test";
import assert from "node:assert/strict";
import { AMOUNT_INPUT_PATTERN, parseAmountInput } from "@/lib/money";

test("amounts typed with thousands separators are understood", () => {
  assert.equal(parseAmountInput("1,500,000"), 1_500_000);
  assert.equal(parseAmountInput(" 250 000.50 "), 250_000.5);
  assert.equal(parseAmountInput("₦12,000"), 12_000);
  assert.equal(parseAmountInput(""), 0);
});

test("text that is not an amount is rejected, not turned into 0", () => {
  assert.ok(Number.isNaN(parseAmountInput("1.500.000")));
  assert.ok(Number.isNaN(parseAmountInput("abc")));
  assert.ok(Number.isNaN(parseAmountInput("-500")));
});

test("the browser pattern accepts the same amounts", () => {
  const re = new RegExp(`^(?:${AMOUNT_INPUT_PATTERN})$`, "v");
  for (const ok of ["1,500,000", "1500000", "250 000.50", "0.5"]) assert.ok(re.test(ok), ok);
  for (const bad of ["abc", "-500", "1.2.3"]) assert.ok(!re.test(bad), bad);
});
