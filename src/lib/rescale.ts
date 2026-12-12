import { MAX_STORABLE_MINOR } from "@/lib/money";

export class RescaleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RescaleError";
  }
}

export interface StoredAmounts {
  fees: number[];
  payments: number[];
}

function formatMajor(minor: number, factor: number, symbol: string): string {
  const digits = Math.max(0, Math.ceil(Math.log10(factor)));
  const text = (minor / factor).toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return `${symbol}${text}`;
}

/**
 * Converts every saved fee and payment from one minor-unit factor to another.
 * It only ever succeeds exactly: if any amount cannot be represented in the
 * new unit (333.33 when switching to whole units) or would exceed what the
 * database can hold, it throws and nothing is changed. Rounding each amount on
 * its own used to leave paid-in-full projects owing a unit.
 */
export function planRescale(
  amounts: StoredAmounts,
  oldFactor: number,
  newFactor: number,
  symbol = "",
): StoredAmounts {
  if (oldFactor === newFactor) return { fees: [...amounts.fees], payments: [...amounts.payments] };

  const inexact: number[] = [];
  let tooLarge = false;
  const convert = (minor: number) => {
    // Both factors are at most 1,000,000 and amounts at most 2^31, so the
    // product stays well inside Number's exact integer range.
    const product = minor * newFactor;
    if (product % oldFactor !== 0) {
      inexact.push(minor);
      return Math.round(product / oldFactor);
    }
    const scaled = product / oldFactor;
    if (Math.abs(scaled) > MAX_STORABLE_MINOR) tooLarge = true;
    return scaled;
  };

  const result = { fees: amounts.fees.map(convert), payments: amounts.payments.map(convert) };

  if (inexact.length > 0) {
    const example = formatMajor(inexact[0], oldFactor, symbol);
    throw new RescaleError(
      `Changing the minor units from ${oldFactor} to ${newFactor} would change ${inexact.length} saved ` +
        `amount${inexact.length === 1 ? "" : "s"} (for example ${example} cannot be stored exactly), ` +
        "which could make a paid project look unpaid. Nothing was changed. Edit those amounts first, " +
        "or keep the current minor units.",
    );
  }
  if (tooLarge) {
    throw new RescaleError(
      `Changing the minor units from ${oldFactor} to ${newFactor} would make some saved amounts too large ` +
        "to store. Nothing was changed.",
    );
  }
  return result;
}
