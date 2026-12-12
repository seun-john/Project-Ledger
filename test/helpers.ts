import type { CurrencySettings, ProjectDTO } from "@/lib/types";

export const NAIRA: CurrencySettings = { code: "NGN", symbol: "₦", minorUnitsPerMajor: 100, fractionDigits: 2 };

/** A ProjectDTO with sensible defaults; override only what a test cares about. */
export function project(overrides: Partial<ProjectDTO> = {}): ProjectDTO {
  return {
    id: "p1",
    clientName: "Sample Client",
    clientContact: "",
    projectTitle: "Sample project",
    serviceType: "Research project",
    stageId: "s1",
    stageName: "In progress",
    totalFeeMinor: 0,
    amountPaidMinor: 0,
    balanceMinor: 0,
    totalFeeFmt: "",
    amountPaidFmt: "",
    balanceFmt: "",
    isOverpaid: false,
    paidPercent: 0,
    paymentStatus: "Not started",
    startDate: "",
    nextDeadline: "",
    defenceDate: "",
    startDateFmt: "—",
    nextDeadlineFmt: "—",
    defenceDateFmt: "—",
    status: "On track",
    notes: "",
    nextStageId: null,
    nextStageName: null,
    payments: [],
    ...overrides,
  };
}
