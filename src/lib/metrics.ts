import { TRACKER_CONFIG } from "@/config/tracker.config";
import { daysUntil, parseDateOnly } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { CurrencySettings, DashboardMetrics, ProjectDTO } from "@/lib/types";

/**
 * The four dashboard cards. Project counts (active, due, overdue) cover only
 * work that is not yet completed, but the outstanding balance covers every
 * project: a client who pays the balance after delivery or defence still owes
 * that money, and it is exactly the money that needs chasing.
 */
export function computeMetrics(
  projects: ProjectDTO[],
  currency: CurrencySettings,
  now: Date = new Date(),
): DashboardMetrics {
  const active = projects.filter((p) => p.status !== "Completed");

  // Overpayments on one project must not cancel out what another client owes.
  const owed = (list: ProjectDTO[]) => list.reduce((sum, p) => sum + Math.max(0, p.balanceMinor), 0);
  const outstandingBalanceMinor = owed(projects);
  const owedOnCompletedMinor = owed(projects.filter((p) => p.status === "Completed"));

  const dueThisWeek = active.filter((p) => {
    const days = daysUntil(parseDateOnly(p.nextDeadline), now);
    return days !== null && days >= 0 && days <= TRACKER_CONFIG.dueThisWeekDays;
  }).length;

  return {
    activeProjects: active.length,
    outstandingBalanceMinor,
    outstandingBalanceFmt: formatMoney(outstandingBalanceMinor, currency),
    owedOnCompletedMinor,
    owedOnCompletedFmt: formatMoney(owedOnCompletedMinor, currency),
    dueThisWeek,
    overdue: active.filter((p) => p.status === "Overdue").length,
  };
}
