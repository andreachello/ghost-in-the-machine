export type PaymentStatus =
  | "pending"
  | "approved"
  | "executed"
  | "failed"
  | "rejected";

export interface Payment {
  id: string;
  employeeSubdomain: string;
  recipientAddress: `0x${string}`;
  amount: number; // USDC (human-readable, 6 decimals)
  currency: string;
  status: PaymentStatus;
  signalId: string;
  decisionId: string;
  txHash?: string;
  createdAt: number;
  executedAt?: number;
}

export interface BatchPayment {
  batchId: string;
  payments: Payment[];
  totalAmount: number;
  status: PaymentStatus;
  txHash?: string;
  createdAt: number;
}
