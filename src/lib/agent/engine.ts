import type { Signal } from "@/types/signal";
import type { Employee } from "@/types/employee";
import type { AgentDecision, CompanyThresholds } from "@/types/decision";
import type { Payment } from "@/types/payment";
import { calculateAmount, checkDuplicate, detectAnomalies } from "./decision-tree";
import { resolveEscalationLevel, escalationToAction } from "./escalation";
import { logDecision } from "./audit-logger";
import { store } from "./store";
import { getCompanyConfig } from "@/lib/ens/reader";

// Default thresholds if company config not available
const DEFAULT_THRESHOLDS: CompanyThresholds = {
  auto: 500,
  notify: 2000,
  pause: 5000,
};

/**
 * Core agent cycle: process a signal for an employee and decide what to do.
 *
 * Signal → Read ENS → Calculate → Duplicate check → Anomaly detection →
 * Threshold evaluation → Execute or Queue for approval
 */
export async function runAgentCycle(
  signal: Signal,
  employee: Employee
): Promise<AgentDecision> {
  const decisionId = crypto.randomUUID();

  // 1. Check if employee is active
  if (employee.status !== "active") {
    const decision: AgentDecision = {
      id: decisionId,
      signalId: signal.id,
      employeeSubdomain: employee.subdomain,
      action: "reject",
      escalationLevel: "escalate_and_suspend",
      amount: 0,
      reason: `Employee status is "${employee.status}" — signal flagged for review`,
      anomalies: [`Inactive employee triggered signal`],
      timestamp: Date.now(),
    };
    logDecision(decision);
    store.addNotification({
      id: crypto.randomUUID(),
      type: "warning",
      title: "Inactive Employee Signal",
      message: `${employee.subdomain} has status "${employee.status}" but triggered a payment signal`,
      decisionId: decision.id,
      timestamp: Date.now(),
      read: false,
    });
    return decision;
  }

  // 2. Calculate amount owed
  const { amount, reason } = calculateAmount(employee, signal);

  if (amount <= 0) {
    const decision: AgentDecision = {
      id: decisionId,
      signalId: signal.id,
      employeeSubdomain: employee.subdomain,
      action: "reject",
      escalationLevel: "fully_automatic",
      amount: 0,
      reason: "Calculated amount is zero or negative",
      anomalies: [],
      timestamp: Date.now(),
    };
    logDecision(decision);
    return decision;
  }

  // 3. Check for duplicates
  const isDuplicate = checkDuplicate(employee, signal);
  if (isDuplicate) {
    const decision: AgentDecision = {
      id: decisionId,
      signalId: signal.id,
      employeeSubdomain: employee.subdomain,
      action: "reject",
      escalationLevel: "notify_and_execute",
      amount,
      reason: `Duplicate detected: ${reason}`,
      anomalies: ["Possible duplicate payment"],
      timestamp: Date.now(),
    };
    logDecision(decision);
    store.addNotification({
      id: crypto.randomUUID(),
      type: "warning",
      title: "Duplicate Payment Blocked",
      message: `Duplicate payment of $${amount} to ${employee.subdomain} was blocked`,
      decisionId: decision.id,
      timestamp: Date.now(),
      read: false,
    });
    return decision;
  }

  // 4. Detect anomalies
  const anomalies = detectAnomalies(employee, amount);

  // 5. Get company thresholds
  const parentDomain = process.env.NEXT_PUBLIC_PARENT_DOMAIN || "acme.eth";
  let thresholds = DEFAULT_THRESHOLDS;
  try {
    const config = await getCompanyConfig(parentDomain);
    if (config) {
      thresholds = config.thresholds;
    }
  } catch {
    // Use defaults
  }

  // 6. Determine escalation level
  const escalationLevel = resolveEscalationLevel(
    amount,
    thresholds,
    anomalies.length
  );
  const action = escalationToAction(escalationLevel);

  // 7. Build decision
  const decision: AgentDecision = {
    id: decisionId,
    signalId: signal.id,
    employeeSubdomain: employee.subdomain,
    action,
    escalationLevel,
    amount,
    reason,
    anomalies,
    timestamp: Date.now(),
  };

  // 8. Act based on decision
  switch (action) {
    case "pay": {
      // Create payment record
      const payment: Payment = {
        id: crypto.randomUUID(),
        employeeSubdomain: employee.subdomain,
        recipientAddress: employee.address,
        amount,
        currency: employee.payCurrency,
        status: "pending",
        signalId: signal.id,
        decisionId: decision.id,
        createdAt: Date.now(),
      };
      store.addPayment(payment);

      if (escalationLevel === "notify_and_execute") {
        store.addNotification({
          id: crypto.randomUUID(),
          type: "info",
          title: "Payment Executed",
          message: `$${amount} to ${employee.subdomain} — ${reason}`,
          decisionId: decision.id,
          timestamp: Date.now(),
          read: false,
        });
      }
      break;
    }

    case "hold": {
      // Queue for CFO approval
      store.addToApprovalQueue(decision);
      const payment: Payment = {
        id: crypto.randomUUID(),
        employeeSubdomain: employee.subdomain,
        recipientAddress: employee.address,
        amount,
        currency: employee.payCurrency,
        status: "pending",
        signalId: signal.id,
        decisionId: decision.id,
        createdAt: Date.now(),
      };
      store.addPayment(payment);
      store.addNotification({
        id: crypto.randomUUID(),
        type: "approval_needed",
        title: "Approval Required",
        message: `$${amount} to ${employee.subdomain} requires CFO approval. ${anomalies.length > 0 ? `Anomalies: ${anomalies.join(", ")}` : ""}`,
        decisionId: decision.id,
        timestamp: Date.now(),
        read: false,
      });
      break;
    }

    case "escalate": {
      // Queue for Ledger sign-off
      store.addToApprovalQueue(decision);
      const payment: Payment = {
        id: crypto.randomUUID(),
        employeeSubdomain: employee.subdomain,
        recipientAddress: employee.address,
        amount,
        currency: employee.payCurrency,
        status: "pending",
        signalId: signal.id,
        decisionId: decision.id,
        createdAt: Date.now(),
      };
      store.addPayment(payment);
      store.addNotification({
        id: crypto.randomUUID(),
        type: "approval_needed",
        title: "Ledger Approval Required",
        message: `$${amount} to ${employee.subdomain} requires Ledger hardware sign-off. ${anomalies.length > 0 ? `Anomalies: ${anomalies.join(", ")}` : ""}`,
        decisionId: decision.id,
        timestamp: Date.now(),
        read: false,
      });
      break;
    }
  }

  // 9. Log decision
  logDecision(decision);

  return decision;
}
