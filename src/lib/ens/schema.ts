import { z } from "zod/v4";
import { ENS_KEYS } from "@/types/ens";

// Validation schemas for ENS text record values
export const employeeRecordSchema = z.object({
  address: z.string().startsWith("0x").length(42),
  role: z.string().min(1),
  type: z.enum(["contractor", "employee"]),
  payStructure: z.enum(["hourly", "monthly", "milestone"]),
  payRate: z.coerce.number().positive(),
  payCurrency: z.string().default("USDC"),
  jurisdiction: z.string().length(2), // ISO country code
  status: z.enum(["active", "inactive", "suspended", "churned"]),
  startDate: z.string().date(),
  lastPaymentHash: z.string().optional(),
  lastPaymentDate: z.string().optional(),
  lastPaymentAmount: z.coerce.number().optional(),
  totalPaid: z.coerce.number().default(0),
  contractHash: z.string().optional(),
});

export const companyConfigSchema = z.object({
  name: z.string().min(1),
  treasury: z.string().startsWith("0x").length(42),
  cfo: z.string().startsWith("0x").length(42),
  usdc: z.string().startsWith("0x").length(42),
  payroll: z.string().startsWith("0x").length(42),
  thresholdAuto: z.coerce.number().positive(),
  thresholdNotify: z.coerce.number().positive(),
  thresholdPause: z.coerce.number().positive(),
});

// Map from ENS text record keys to employee record fields
export const EMPLOYEE_KEY_MAP: Record<string, string> = {
  [ENS_KEYS.ADDRESS]: "address",
  [ENS_KEYS.ROLE]: "role",
  [ENS_KEYS.TYPE]: "type",
  [ENS_KEYS.PAY_STRUCTURE]: "payStructure",
  [ENS_KEYS.PAY_RATE]: "payRate",
  [ENS_KEYS.PAY_CURRENCY]: "payCurrency",
  [ENS_KEYS.JURISDICTION]: "jurisdiction",
  [ENS_KEYS.STATUS]: "status",
  [ENS_KEYS.START_DATE]: "startDate",
  [ENS_KEYS.PAYMENT_LAST_HASH]: "lastPaymentHash",
  [ENS_KEYS.PAYMENT_LAST_DATE]: "lastPaymentDate",
  [ENS_KEYS.PAYMENT_LAST_AMOUNT]: "lastPaymentAmount",
  [ENS_KEYS.PAYMENT_TOTAL_PAID]: "totalPaid",
  [ENS_KEYS.CONTRACT_HASH]: "contractHash",
};

// Reverse map: field name → ENS key
export const FIELD_TO_ENS_KEY: Record<string, string> = Object.fromEntries(
  Object.entries(EMPLOYEE_KEY_MAP).map(([k, v]) => [v, k])
);
