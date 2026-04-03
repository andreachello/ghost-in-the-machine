import type { Signal } from "@/types/signal";
import { pushSignal, markProcessed } from "./queue";
import { getEmployeeRecord } from "@/lib/ens/reader";
import { runAgentCycle } from "@/lib/agent/engine";
import type { AgentDecision } from "@/types/decision";

/**
 * Process a new signal: validate, enrich, dispatch to agent engine
 */
export async function processSignal(
  signal: Signal
): Promise<AgentDecision | null> {
  // Add to queue
  pushSignal(signal);

  // Validate the target employee exists
  const employee = await getEmployeeRecord(signal.targetSubdomain);
  if (!employee) {
    markProcessed(signal.id);
    return null;
  }

  // Dispatch to the agent engine
  const decision = await runAgentCycle(signal, employee);

  // Mark signal as processed
  markProcessed(signal.id);

  return decision;
}

/**
 * Process multiple signals in sequence
 */
export async function processSignals(
  signals: Signal[]
): Promise<AgentDecision[]> {
  const decisions: AgentDecision[] = [];
  for (const signal of signals) {
    const decision = await processSignal(signal);
    if (decision) {
      decisions.push(decision);
    }
  }
  return decisions;
}
