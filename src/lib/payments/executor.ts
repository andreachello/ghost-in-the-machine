import { parseUnits } from "viem";
import { publicClient, getAgentWalletClient, getAgentAccount } from "@/lib/ens/client";
import { mockUsdcAbi, payrollBatchAbi } from "@/lib/contracts/abis";
import { MOCK_USDC_ADDRESS, PAYROLL_BATCH_ADDRESS } from "@/lib/contracts/addresses";
import { updatePaymentRecords } from "@/lib/ens/writer";
import { store } from "@/lib/agent/store";
import type { Payment } from "@/types/payment";

/**
 * Execute a single USDC payment to an employee
 */
export async function executeSinglePayment(
  payment: Payment,
  orgDomain?: string
): Promise<{ txHash: `0x${string}`; success: boolean }> {
  const domain = orgDomain || payment.employeeSubdomain;
  const walletClient = getAgentWalletClient(domain);
  const account = getAgentAccount(domain);
  const amountRaw = parseUnits(payment.amount.toString(), 6);

  try {
    // Check allowance and approve if needed
    const allowance = await publicClient.readContract({
      address: MOCK_USDC_ADDRESS,
      abi: mockUsdcAbi,
      functionName: "allowance",
      args: [account.address, PAYROLL_BATCH_ADDRESS],
    });

    if ((allowance as bigint) < amountRaw) {
      const approveHash = await walletClient.writeContract({
        address: MOCK_USDC_ADDRESS,
        abi: mockUsdcAbi,
        functionName: "approve",
        args: [PAYROLL_BATCH_ADDRESS, amountRaw * BigInt(10)],
      });
      await publicClient.waitForTransactionReceipt({ hash: approveHash });
    }

    // Execute payment through PayrollBatch contract
    const signalIdBytes = `0x${Buffer.from(payment.signalId.replace(/-/g, "")).toString("hex").padEnd(64, "0")}` as `0x${string}`;

    const txHash = await walletClient.writeContract({
      address: PAYROLL_BATCH_ADDRESS,
      abi: payrollBatchAbi,
      functionName: "executeSingle",
      args: [
        payment.recipientAddress,
        amountRaw,
        payment.employeeSubdomain,
        signalIdBytes,
      ],
    });

    // Wait for confirmation
    await publicClient.waitForTransactionReceipt({ hash: txHash });

    // Update payment record
    store.updatePayment(payment.id, {
      status: "executed",
      txHash,
      executedAt: Date.now(),
    });

    // Update ENS payment records
    const employee = store.getEmployeeBySubdomain(payment.employeeSubdomain);
    if (employee) {
      try {
        await updatePaymentRecords(
          payment.employeeSubdomain,
          txHash,
          payment.amount,
          employee.totalPaid
        );
      } catch (ensError) {
        console.error("[Payment] Failed to update ENS records:", ensError);
      }
    }

    store.addNotification({
      id: crypto.randomUUID(),
      type: "payment_executed",
      title: "Payment Sent",
      message: `$${payment.amount} USDC sent to ${payment.employeeSubdomain}`,
      decisionId: payment.decisionId,
      timestamp: Date.now(),
      read: false,
    });

    return { txHash, success: true };
  } catch (error) {
    console.error("[Payment] Execution failed:", error);
    store.updatePayment(payment.id, { status: "failed" });
    return {
      txHash: "0x0" as `0x${string}`,
      success: false,
    };
  }
}

/**
 * Get treasury USDC balance
 */
export async function getTreasuryBalance(orgDomain: string): Promise<bigint> {
  const account = getAgentAccount(orgDomain);
  const balance = await publicClient.readContract({
    address: MOCK_USDC_ADDRESS,
    abi: mockUsdcAbi,
    functionName: "balanceOf",
    args: [account.address],
  });
  return balance as bigint;
}

/**
 * Mint mock USDC to the treasury (test only)
 */
export async function mintToTreasury(amount: number, orgDomain: string): Promise<`0x${string}`> {
  const walletClient = getAgentWalletClient(orgDomain);
  const account = getAgentAccount(orgDomain);
  const amountRaw = parseUnits(amount.toString(), 6);

  const hash = await walletClient.writeContract({
    address: MOCK_USDC_ADDRESS,
    abi: mockUsdcAbi,
    functionName: "mint",
    args: [account.address, amountRaw],
  });

  await publicClient.waitForTransactionReceipt({ hash });
  return hash;
}
