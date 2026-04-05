import { parseUnits, keccak256, toHex } from "viem";
import { publicClient, getAgentWalletClient, getAgentAccount } from "@/lib/ens/client";
import { mockUsdcAbi, payrollBatchAbi } from "@/lib/contracts/abis";
import { MOCK_USDC_ADDRESS, PAYROLL_BATCH_ADDRESS } from "@/lib/contracts/addresses";
import { store } from "@/lib/agent/store";
import type { Payment } from "@/types/payment";

interface BatchPaymentInput {
  recipient: `0x${string}`;
  amount: bigint;
  ensSubdomain: string;
  signalId: `0x${string}`;
}

/**
 * Execute a batch of payments in a single transaction
 */
export async function executeBatchPayment(
  payments: Payment[],
  orgDomain: string
): Promise<{ txHash: `0x${string}`; success: boolean }> {
  const walletClient = getAgentWalletClient(orgDomain);
  const account = getAgentAccount(orgDomain);

  // Calculate total amount needed
  const totalAmount = payments.reduce(
    (sum, p) => sum + parseUnits(p.amount.toString(), 6),
    BigInt(0)
  );

  try {
    // Approve total amount
    const approveHash = await walletClient.writeContract({
      address: MOCK_USDC_ADDRESS,
      abi: mockUsdcAbi,
      functionName: "approve",
      args: [PAYROLL_BATCH_ADDRESS, totalAmount],
    });
    await publicClient.waitForTransactionReceipt({ hash: approveHash });

    // Build batch payload
    const batchId = keccak256(
      toHex(`batch-${Date.now()}-${payments.length}`)
    );

    const batchPayments: BatchPaymentInput[] = payments.map((p) => ({
      recipient: p.recipientAddress,
      amount: parseUnits(p.amount.toString(), 6),
      ensSubdomain: p.employeeSubdomain,
      signalId: `0x${Buffer.from(p.signalId.replace(/-/g, "")).toString("hex").padEnd(64, "0")}` as `0x${string}`,
    }));

    const txHash = await walletClient.writeContract({
      address: PAYROLL_BATCH_ADDRESS,
      abi: payrollBatchAbi,
      functionName: "executeBatch",
      args: [batchId, batchPayments],
    });

    await publicClient.waitForTransactionReceipt({ hash: txHash });

    // Update all payment records
    for (const payment of payments) {
      store.updatePayment(payment.id, {
        status: "executed",
        txHash,
        executedAt: Date.now(),
      });
    }

    return { txHash, success: true };
  } catch (error) {
    console.error("[Batch] Execution failed:", error);
    for (const payment of payments) {
      store.updatePayment(payment.id, { status: "failed" });
    }
    return { txHash: "0x0" as `0x${string}`, success: false };
  }
}
