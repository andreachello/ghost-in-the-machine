export type EscalationLevel =
  | "fully_automatic"
  | "notify_and_execute"
  | "pause_and_brief"
  | "escalate_and_suspend";

export type DecisionAction = "pay" | "hold" | "escalate" | "reject";

export interface AgentDecision {
  id: string;
  signalId: string;
  employeeSubdomain: string;
  action: DecisionAction;
  escalationLevel: EscalationLevel;
  amount: number; // USDC
  reason: string;
  anomalies: string[];
  timestamp: number;
  txHash?: string;
  approvedBy?: string;
  approvedAt?: number;
}

export interface CompanyThresholds {
  auto: number;     // Fully automatic ceiling
  notify: number;   // Notify and execute ceiling
  pause: number;    // Pause and brief ceiling
  // Above pause = escalate_and_suspend
}

export interface CompanyConfig {
  name: string;
  treasury: `0x${string}`;
  cfo: `0x${string}`;
  usdc: `0x${string}`;
  payroll: `0x${string}`;
  thresholds: CompanyThresholds;
}
