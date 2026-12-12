import { toMajor } from "@/lib/money";
import type { CurrencySettings, ProjectDTO } from "@/lib/types";

const COLUMNS = [
  "Client",
  "Client contact",
  "Project title",
  "Service type",
  "Stage",
  "Total fee",
  "Amount paid",
  "Balance",
  "Payment status",
  "Start date",
  "Next deadline",
  "Defence date",
  "Health status",
  "Notes",
] as const;

/**
 * Quotes a cell for CSV. Text starting with = + - @ (or a tab/carriage return)
 * gets a leading apostrophe so Excel and other spreadsheets show it as text
 * instead of running it as a formula. Numbers are left alone so negative
 * balances still sum.
 */
function escapeCell(value: string | number): string {
  let text = String(value ?? "");
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function toCsv(rows: ReadonlyArray<ReadonlyArray<string | number>>): string {
  return rows.map((row) => row.map(escapeCell).join(",")).join("\r\n");
}

/**
 * Project list as CSV for accounting. Amounts are written as bare numbers in
 * major units so a spreadsheet sums them; the currency symbol would make the
 * column text. Dates stay ISO for the same reason.
 */
export function projectsToCsv(projects: ProjectDTO[], currency: CurrencySettings): string {
  const rows = projects.map((p) => [
    p.clientName,
    p.clientContact,
    p.projectTitle,
    p.serviceType,
    p.stageName,
    toMajor(p.totalFeeMinor, currency),
    toMajor(p.amountPaidMinor, currency),
    toMajor(p.balanceMinor, currency),
    p.paymentStatus,
    p.startDate,
    p.nextDeadline,
    p.defenceDate,
    p.status,
    p.notes.replace(/\r?\n/g, " "),
  ]);

  return toCsv([COLUMNS, ...rows]);
}

const PAYMENT_COLUMNS = ["Client", "Project title", "Payment date", "Amount", "Method", "Note"] as const;

/** Every recorded payment, one per row, so the payment history can be kept or audited. */
export function paymentsToCsv(projects: ProjectDTO[], currency: CurrencySettings): string {
  const rows = projects.flatMap((p) =>
    p.payments.map((payment) => [
      p.clientName,
      p.projectTitle,
      payment.date,
      toMajor(payment.amountMinor, currency),
      payment.method,
      payment.note.replace(/\r?\n/g, " "),
    ]),
  );
  return toCsv([PAYMENT_COLUMNS, ...rows]);
}
