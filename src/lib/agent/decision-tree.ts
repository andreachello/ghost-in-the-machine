import type { Employee } from "@/types/employee";
import type { Signal } from "@/types/signal";
import { store } from "./store";

export interface CalculationResult {
  amount: number;
  reason: string;
}

/**
 * Calculate the payment amount based on the signal type and employee pay structure
 */
export function calculateAmount(
  employee: Employee,
  signal: Signal
): CalculationResult {
  const data = signal.data;

  switch (employee.payStructure) {
    case "hourly": {
      if (data.kind === "work_completion" && data.hoursLogged) {
        const amount = data.hoursLogged * employee.payRate;
        return {
          amount,
          reason: `${data.hoursLogged}h @ $${employee.payRate}/hr`,
        };
      }
      // Default to 1 unit of work if no hours specified
      return {
        amount: employee.payRate,
        reason: `1 unit @ $${employee.payRate}/hr (hours not specified)`,
      };
    }

    case "monthly": {
      return {
        amount: employee.payRate,
        reason: `Monthly salary: $${employee.payRate}`,
      };
    }

    case "milestone": {
      return {
        amount: employee.payRate,
        reason: `Milestone payment: $${employee.payRate}`,
      };
    }

    default:
      return { amount: 0, reason: "Unknown pay structure" };
  }
}

/**
 * Check if this payment would be a duplicate
 */
export function checkDuplicate(employee: Employee, signal: Signal): boolean {
  if (!employee.lastPaymentDate) return false;

  const lastPayDate = new Date(employee.lastPaymentDate).getTime();
  const now = Date.now();
  const hoursSinceLastPay = (now - lastPayDate) / (1000 * 60 * 60);

  // For monthly payments, check if already paid this month
  if (employee.payStructure === "monthly") {
    const lastPay = new Date(employee.lastPaymentDate);
    const today = new Date();
    if (
      lastPay.getMonth() === today.getMonth() &&
      lastPay.getFullYear() === today.getFullYear()
    ) {
      return true;
    }
  }

  // For any structure, flag if paid within last 24 hours
  if (hoursSinceLastPay < 24 && employee.payStructure !== "hourly") {
    return true;
  }

  return false;
}

/**
 * Detect anomalies in the payment
 */
export function detectAnomalies(
  employee: Employee,
  amount: number
): string[] {
  const anomalies: string[] = [];

  // Check if amount is significantly higher than normal
  if (employee.lastPaymentAmount && amount > employee.lastPaymentAmount * 2) {
    anomalies.push(
      `Amount ($${amount}) is >2x last payment ($${employee.lastPaymentAmount})`
    );
  }

  // Check for very large payments relative to rate
  if (employee.payStructure === "hourly" && amount > employee.payRate * 200) {
    anomalies.push(`Amount implies >200 hours of work`);
  }

  // Check if this is a new employee (first payment)
  if (!employee.lastPaymentHash) {
    anomalies.push("First payment to this employee");
  }

  // Check recent payment history from store
  const recentPayments = store
    .getPaymentsByEmployee(employee.subdomain)
    .filter((p) => p.status === "executed")
    .slice(-5);

  if (recentPayments.length > 0) {
    const avgAmount =
      recentPayments.reduce((sum, p) => sum + p.amount, 0) /
      recentPayments.length;
    if (amount > avgAmount * 3) {
      anomalies.push(
        `Amount ($${amount}) is >3x recent average ($${avgAmount.toFixed(0)})`
      );
    }
  }

  return anomalies;
}
