import { TRACKER_CONFIG } from "@/config/tracker.config";
import type { CurrencySettings } from "@/lib/types";

export const DEFAULT_CURRENCY: CurrencySettings = {
  code: TRACKER_CONFIG.defaultSettings.code,
  symbol: TRACKER_CONFIG.defaultSettings.symbol,
  minorUnitsPerMajor: TRACKER_CONFIG.defaultSettings.minorUnitsPerMajor,
  fractionDigits: TRACKER_CONFIG.defaultSettings.fractionDigits,
};

/** Major units to integer minor units for exact storage. */
export function toMinor(major: number, currency: CurrencySettings = DEFAULT_CURRENCY): number {
  if (!Number.isFinite(major)) return 0;
  return Math.round(major * currency.minorUnitsPerMajor);
}

export function toMajor(minor: number, currency: CurrencySettings = DEFAULT_CURRENCY): number {
  return minor / currency.minorUnitsPerMajor;
}

export function formatMoney(minor: number, currency: CurrencySettings = DEFAULT_CURRENCY): string {
  const major = toMajor(minor, currency);
  const sign = major < 0 ? "-" : "";
  const abs = Math.abs(major).toLocaleString("en-US", {
    minimumFractionDigits: currency.fractionDigits,
    maximumFractionDigits: currency.fractionDigits,
  });
  return `${sign}${currency.symbol}${abs}`;
}

export function moneyInputStep(currency: CurrencySettings): number {
  return 1 / currency.minorUnitsPerMajor;
}

/** Largest amount the database's money columns (32-bit integers) can hold. */
export const MAX_STORABLE_MINOR = 2_147_483_647;

export class AmountTooLargeError extends Error {
  constructor(currency: CurrencySettings) {
    super(
      `Amounts above ${formatMoney(MAX_STORABLE_MINOR, currency)} cannot be stored. ` +
        "Split the fee into smaller projects or payments.",
    );
    this.name = "AmountTooLargeError";
  }
}

/** Like toMinor, but refuses amounts the database cannot hold. */
export function toStorableMinor(major: number, currency: CurrencySettings = DEFAULT_CURRENCY): number {
  const minor = toMinor(major, currency);
  if (Math.abs(minor) > MAX_STORABLE_MINOR) throw new AmountTooLargeError(currency);
  return minor;
}

/**
 * Browser `pattern` for amount boxes: digits with optional comma or space
 * thousands separators and a decimal point ("1,500,000", "250 000.50").
 */
export const AMOUNT_INPUT_PATTERN = "\\p{Sc}?\\s*\\d[\\d, ]*(\\.\\d+)?";

/**
 * Reads an amount the way people type it: "1,500,000", "250 000.50" or
 * "₦12,000". Empty means 0; anything else that is not a plain non-negative
 * number gives NaN so the form can refuse it rather than save 0.
 */
export function parseAmountInput(text: string): number {
  const cleaned = text.trim().replace(/^\p{Sc}/u, "").replace(/[,\s]/g, "");
  if (cleaned === "") return 0;
  return /^\d+(\.\d+)?$/.test(cleaned) || /^\.\d+$/.test(cleaned) ? Number(cleaned) : NaN;
}
