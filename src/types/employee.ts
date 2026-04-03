export type EmploymentType = "contractor" | "employee";
export type PayStructure = "hourly" | "monthly" | "milestone";
export type EmployeeStatus = "active" | "inactive" | "suspended" | "churned";

export interface Employee {
  subdomain: string; // e.g., "alice.acme.eth"
  address: `0x${string}`;
  role: string;
  type: EmploymentType;
  payStructure: PayStructure;
  payRate: number; // USDC amount
  payCurrency: string;
  jurisdiction: string; // ISO country code
  status: EmployeeStatus;
  startDate: string; // ISO date
  lastPaymentHash?: string;
  lastPaymentDate?: string;
  lastPaymentAmount?: number;
  totalPaid: number;
  contractHash?: string; // IPFS hash
}
