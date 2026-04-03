import type { AgentDecision } from "@/types/decision";
import { store } from "./store";

/**
 * Log an agent decision to the audit trail
 */
export function logDecision(decision: AgentDecision): void {
  store.addDecision(decision);

  // Console log for development visibility
  const emoji =
    decision.action === "pay"
      ? "PAID"
      : decision.action === "hold"
        ? "HELD"
        : decision.action === "escalate"
          ? "ESCALATED"
          : "REJECTED";

  console.log(
    `[Agent] ${emoji} | ${decision.employeeSubdomain} | $${decision.amount} | ${decision.escalationLevel} | ${decision.reason}`
  );

  if (decision.anomalies.length > 0) {
    console.log(`[Agent] Anomalies: ${decision.anomalies.join(", ")}`);
  }
}

/**
 * Get the full audit trail for a specific employee
 */
export function getEmployeeAuditTrail(subdomain: string): AgentDecision[] {
  return store
    .getDecisions()
    .filter((d) => d.employeeSubdomain === subdomain);
}

/**
 * Get the full audit trail
 */
export function getFullAuditTrail(): AgentDecision[] {
  return store.getDecisions();
}
