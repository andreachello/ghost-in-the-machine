/**
 * Ledger hardware wallet integration for payment approvals.
 *
 * The Ledger signs transactions client-side in the browser:
 * 1. CFO opens approvals page
 * 2. Clicks approve on an escalated payment
 * 3. Browser constructs the transaction
 * 4. Ledger signs it via WebUSB
 * 5. Browser submits the signed transaction to Sepolia
 *
 * Note: This module provides the transaction construction logic.
 * The actual Ledger transport runs in the browser via @ledgerhq packages.
 */

import { parseUnits, encodeFunctionData } from "viem";
import { payrollBatchAbi, mockUsdcAbi } from "@/lib/contracts/abis";
import { MOCK_USDC_ADDRESS, PAYROLL_BATCH_ADDRESS } from "@/lib/contracts/addresses";
import type { Payment } from "@/types/payment";

/**
 * Build the approve + execute transaction data for Ledger signing.
 * Returns the raw transaction data that needs to be signed by the Ledger.
 */
export function buildApprovalTxData(payment: Payment): {
  approveTx: { to: `0x${string}`; data: `0x${string}` };
  executeTx: { to: `0x${string}`; data: `0x${string}` };
} {
  const amountRaw = parseUnits(payment.amount.toString(), 6);
  const signalIdBytes = `0x${Buffer.from(payment.signalId.replace(/-/g, "")).toString("hex").padEnd(64, "0")}` as `0x${string}`;

  const approveData = encodeFunctionData({
    abi: mockUsdcAbi,
    functionName: "approve",
    args: [PAYROLL_BATCH_ADDRESS, amountRaw],
  });

  const executeData = encodeFunctionData({
    abi: payrollBatchAbi,
    functionName: "executeSingle",
    args: [
      payment.recipientAddress,
      amountRaw,
      payment.employeeSubdomain,
      signalIdBytes,
    ],
  });

  return {
    approveTx: { to: MOCK_USDC_ADDRESS, data: approveData },
    executeTx: { to: PAYROLL_BATCH_ADDRESS, data: executeData },
  };
}
