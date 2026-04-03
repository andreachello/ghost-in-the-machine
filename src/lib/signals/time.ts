import type { Signal, TimeBasedData } from "@/types/signal";
import type { Employee } from "@/types/employee";

/**
 * Generate time-based payment signals for all active employees.
 * Called by a cron job or manual trigger at end of pay period.
 */
export function generateTimeSignals(
  employees: Employee[],
  period: "monthly" | "biweekly" | "weekly" = "monthly"
): Signal[] {
  const now = new Date();
  const signals: Signal[] = [];

  for (const emp of employees) {
    // Only generate signals for active employees with monthly/hourly structure
    if (emp.status !== "active") continue;
    if (emp.payStructure === "milestone") continue;

    const periodStart = getPeriodStart(now, period);
    const periodEnd = now.toISOString().split("T")[0];

    const data: TimeBasedData = {
      kind: "time_based",
      period,
      periodStart,
      periodEnd,
    };

    signals.push({
      id: crypto.randomUUID(),
      type: "time_based",
      source: "cron",
      targetSubdomain: emp.subdomain,
      timestamp: Date.now(),
      data,
      processed: false,
    });
  }

  return signals;
}

function getPeriodStart(now: Date, period: string): string {
  const d = new Date(now);
  switch (period) {
    case "monthly":
      d.setMonth(d.getMonth() - 1);
      break;
    case "biweekly":
      d.setDate(d.getDate() - 14);
      break;
    case "weekly":
      d.setDate(d.getDate() - 7);
      break;
  }
  return d.toISOString().split("T")[0];
}
