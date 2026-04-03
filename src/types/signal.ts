export type SignalType =
  | "work_completion"
  | "time_based"
  | "financial"
  | "human";

export type SignalSource =
  | "github"
  | "cron"
  | "treasury_monitor"
  | "dashboard"
  | "manual";

export interface Signal {
  id: string;
  type: SignalType;
  source: SignalSource;
  targetSubdomain: string; // ENS subdomain of the employee
  timestamp: number;
  data: SignalData;
  processed: boolean;
}

export interface WorkCompletionData {
  kind: "work_completion";
  description: string;
  reference?: string; // PR URL, ticket ID, etc.
  hoursLogged?: number;
  milestoneId?: string;
}

export interface TimeBasedData {
  kind: "time_based";
  period: "monthly" | "biweekly" | "weekly";
  periodStart: string;
  periodEnd: string;
}

export interface FinancialData {
  kind: "financial";
  event: "low_balance" | "rate_favorable" | "threshold_exceeded";
  details: string;
}

export interface HumanData {
  kind: "human";
  action: "approve" | "dispute" | "status_change" | "manual_pay";
  actor: string;
  note?: string;
}

export type SignalData =
  | WorkCompletionData
  | TimeBasedData
  | FinancialData
  | HumanData;
