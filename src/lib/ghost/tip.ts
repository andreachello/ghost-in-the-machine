import { publicClient, getAgentAccount } from "@/lib/ens/client";
import { parseEther, formatEther } from "viem";

/**
 * Get the ghost's wallet address (where tips should be sent)
 */
export function getGhostWalletAddress(): `0x${string}` {
  return getAgentAccount().address;
}

/**
 * Get current ETH balance of the ghost's wallet
 */
export async function getGhostBalance(): Promise<{ wei: bigint; eth: string; usd: number }> {
  const address = getGhostWalletAddress();
  const balance = await publicClient.getBalance({ address });
  const eth = formatEther(balance);
  // Rough ETH price estimate for display (update as needed)
  const ethPrice = 1800;
  return {
    wei: balance,
    eth,
    usd: Number(eth) * ethPrice,
  };
}

/**
 * Verify that a tip transaction was sent to the ghost's wallet
 */
export async function verifyTip(txHash: `0x${string}`): Promise<{
  verified: boolean;
  amount?: string;
  sender?: string;
  error?: string;
}> {
  try {
    const receipt = await publicClient.getTransactionReceipt({ hash: txHash });
    if (receipt.status !== "success") {
      return { verified: false, error: "Transaction failed" };
    }

    const tx = await publicClient.getTransaction({ hash: txHash });
    const ghostAddress = getGhostWalletAddress().toLowerCase();

    if (tx.to?.toLowerCase() !== ghostAddress) {
      return { verified: false, error: "Transaction not sent to ghost wallet" };
    }

    return {
      verified: true,
      amount: formatEther(tx.value),
      sender: tx.from,
    };
  } catch (err) {
    return { verified: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}
