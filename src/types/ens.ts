// ENS text record key constants for employee subdomains
export const ENS_KEYS = {
  // Employee record keys
  ADDRESS: "addr",
  ROLE: "role",
  TYPE: "type",
  PAY_STRUCTURE: "pay.structure",
  PAY_RATE: "pay.rate",
  PAY_CURRENCY: "pay.currency",
  JURISDICTION: "jurisdiction",
  STATUS: "status",
  START_DATE: "start_date",
  PAYMENT_LAST_HASH: "payment.last_hash",
  PAYMENT_LAST_DATE: "payment.last_date",
  PAYMENT_LAST_AMOUNT: "payment.last_amount",
  PAYMENT_TOTAL_PAID: "payment.total_paid",
  CONTRACT_HASH: "contract.hash",

  // Company config keys (on parent domain)
  COMPANY_NAME: "company.name",
  COMPANY_TREASURY: "company.treasury",
  COMPANY_CFO: "company.cfo",
  COMPANY_USDC: "company.usdc",
  COMPANY_PAYROLL: "company.payroll",
  COMPANY_THRESHOLD_AUTO: "company.threshold.auto",
  COMPANY_THRESHOLD_NOTIFY: "company.threshold.notify",
  COMPANY_THRESHOLD_PAUSE: "company.threshold.pause",
} as const;

export type EnsKey = (typeof ENS_KEYS)[keyof typeof ENS_KEYS];
