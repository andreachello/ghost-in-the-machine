import { publicClient } from "./client";
import { ENS_KEYS } from "@/types/ens";
import { EMPLOYEE_KEY_MAP } from "./schema";
import type { Employee } from "@/types/employee";
import type { CompanyConfig, CompanyThresholds } from "@/types/decision";

/**
 * Read a single text record from an ENS name
 */
export async function getTextRecord(
  name: string,
  key: string
): Promise<string | null> {
  try {
    const result = await publicClient.getEnsText({ name, key });
    return result ?? null;
  } catch {
    return null;
  }
}

/**
 * Read all employee records from an ENS subdomain
 */
export async function getEmployeeRecord(
  subdomain: string
): Promise<Employee | null> {
  const keys = Object.keys(EMPLOYEE_KEY_MAP);

  const results = await Promise.allSettled(
    keys.map((key) => getTextRecord(subdomain, key))
  );

  const raw: Record<string, string | null> = {};
  keys.forEach((key, i) => {
    const result = results[i];
    raw[EMPLOYEE_KEY_MAP[key]] =
      result.status === "fulfilled" ? result.value : null;
  });

  // If no address found, this subdomain doesn't have employee data
  if (!raw.address) return null;

  return {
    subdomain,
    address: raw.address as `0x${string}`,
    role: raw.role || "unknown",
    type: (raw.type as Employee["type"]) || "contractor",
    payStructure: (raw.payStructure as Employee["payStructure"]) || "monthly",
    payRate: raw.payRate ? Number(raw.payRate) : 0,
    payCurrency: raw.payCurrency || "USDC",
    jurisdiction: raw.jurisdiction || "US",
    status: (raw.status as Employee["status"]) || "active",
    startDate: raw.startDate || new Date().toISOString().split("T")[0],
    lastPaymentHash: raw.lastPaymentHash || undefined,
    lastPaymentDate: raw.lastPaymentDate || undefined,
    lastPaymentAmount: raw.lastPaymentAmount
      ? Number(raw.lastPaymentAmount)
      : undefined,
    totalPaid: raw.totalPaid ? Number(raw.totalPaid) : 0,
    contractHash: raw.contractHash || undefined,
  };
}

/**
 * Read company configuration from parent ENS domain
 */
export async function getCompanyConfig(
  parentDomain: string
): Promise<CompanyConfig | null> {
  const keys = [
    ENS_KEYS.COMPANY_NAME,
    ENS_KEYS.COMPANY_TREASURY,
    ENS_KEYS.COMPANY_CFO,
    ENS_KEYS.COMPANY_USDC,
    ENS_KEYS.COMPANY_PAYROLL,
    ENS_KEYS.COMPANY_THRESHOLD_AUTO,
    ENS_KEYS.COMPANY_THRESHOLD_NOTIFY,
    ENS_KEYS.COMPANY_THRESHOLD_PAUSE,
  ];

  const results = await Promise.allSettled(
    keys.map((key) => getTextRecord(parentDomain, key))
  );

  const values = results.map((r) =>
    r.status === "fulfilled" ? r.value : null
  );

  if (!values[0]) return null;

  const thresholds: CompanyThresholds = {
    auto: values[5] ? Number(values[5]) : 500,
    notify: values[6] ? Number(values[6]) : 2000,
    pause: values[7] ? Number(values[7]) : 5000,
  };

  return {
    name: values[0],
    treasury: (values[1] || "0x0") as `0x${string}`,
    cfo: (values[2] || "0x0") as `0x${string}`,
    usdc: (values[3] || "0x0") as `0x${string}`,
    payroll: (values[4] || "0x0") as `0x${string}`,
    thresholds,
  };
}
