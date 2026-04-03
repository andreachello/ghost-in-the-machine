import type { EscalationLevel, CompanyThresholds } from "@/types/decision";

/**
 * Determine the escalation level based on the payment amount and company thresholds.
 * Anomalies bump the level up by one.
 */
export function resolveEscalationLevel(
  amount: number,
  thresholds: CompanyThresholds,
  anomalyCount: number
): EscalationLevel {
  let level: EscalationLevel;

  if (amount <= thresholds.auto) {
    level = "fully_automatic";
  } else if (amount <= thresholds.notify) {
    level = "notify_and_execute";
  } else if (amount <= thresholds.pause) {
    level = "pause_and_brief";
  } else {
    level = "escalate_and_suspend";
  }

  // Bump up for anomalies
  if (anomalyCount > 0) {
    level = bumpEscalationLevel(level, anomalyCount);
  }

  return level;
}

const ESCALATION_ORDER: EscalationLevel[] = [
  "fully_automatic",
  "notify_and_execute",
  "pause_and_brief",
  "escalate_and_suspend",
];

function bumpEscalationLevel(
  current: EscalationLevel,
  bumps: number
): EscalationLevel {
  const currentIndex = ESCALATION_ORDER.indexOf(current);
  const newIndex = Math.min(currentIndex + bumps, ESCALATION_ORDER.length - 1);
  return ESCALATION_ORDER[newIndex];
}

/**
 * Determine the action to take based on escalation level
 */
export function escalationToAction(
  level: EscalationLevel
): "pay" | "hold" | "escalate" {
  switch (level) {
    case "fully_automatic":
    case "notify_and_execute":
      return "pay";
    case "pause_and_brief":
      return "hold";
    case "escalate_and_suspend":
      return "escalate";
  }
}
