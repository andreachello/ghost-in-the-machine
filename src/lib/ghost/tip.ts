import { publicClient } from "@/lib/ens/client";
import { getAgentAddress, isUnlocked } from "@/lib/agent-keys/manager";
import { getAgent } from "@/lib/agent-ens/store";
import { formatEther, formatUnits, erc20Abi } from "viem";
import { privateKeyToAccount } from "viem/accounts";

const USDC_ADDRESS = (process.env.NEXT_PUBLIC_USDC_ADDRESS || "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48") as `0x${string}`;
const USDC_DECIMALS = 6;

// Derive address from AGENT_PRIVATE_KEY env var
const envPrivateKey = process.env.AGENT_PRIVATE_KEY as `0x${string}` | undefined;
const envWalletAddress = envPrivateKey ? privateKeyToAccount(envPrivateKey).address : null;

/**
 * Get the ghost's wallet address for a specific subdomain.
 * Priority: unlocked keys → env private key → agent state.
 */
export function getGhostWalletAddress(subdomain: string): `0x${string}` | null {
  // Try unlocked keys first (needed for signing transactions)
  if (isUnlocked(subdomain)) {
    return getAgentAddress(subdomain);
  }
  // Only ghost gets the env private key wallet fallback
  if (envWalletAddress && subdomain.startsWith("ghost.")) return envWalletAddress;
  // Fall back to address stored in agent state
  const agent = getAgent(subdomain);
  if (agent?.identity?.address && agent.identity.address !== "0x0") {
    return agent.identity.address as `0x${string}`;
  }
  return null;
}

/**
 * Get both ETH and USDC balances for a specific agent
 */
export async function getGhostBalances(subdomain: string): Promise<{
  eth: number;
  ethWei: bigint;
  usdc: number;
  usdcRaw: bigint;
  walletAddress: string;
}> {
  const address = getGhostWalletAddress(subdomain);
  if (!address) {
    return { eth: 0, ethWei: BigInt(0), usdc: 0, usdcRaw: BigInt(0), walletAddress: "0x0" };
  }

  const [ethBalance, usdcBalance] = await Promise.all([
    publicClient.getBalance({ address }),
    publicClient.readContract({
      address: USDC_ADDRESS,
      abi: erc20Abi,
      functionName: "balanceOf",
      args: [address],
    }).catch(() => BigInt(0)),
  ]);

  return {
    eth: Number(formatEther(ethBalance)),
    ethWei: ethBalance,
    usdc: Number(formatUnits(usdcBalance as bigint, USDC_DECIMALS)),
    usdcRaw: usdcBalance as bigint,
    walletAddress: address,
  };
}

/**
 * Verify a tip transaction (ETH or USDC)
 */
export async function verifyTip(txHash: `0x${string}`, subdomain?: string): Promise<{
  verified: boolean;
  amount?: string;
  token?: "ETH" | "USDC";
  sender?: string;
  error?: string;
}> {
  try {
    const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash, timeout: 60_000 });
    if (receipt.status !== "success") {
      return { verified: false, error: "Transaction failed" };
    }

    const tx = await publicClient.getTransaction({ hash: txHash });
    if (!tx) {
      return { verified: false, error: "Transaction data unavailable" };
    }
    const walletAddr = subdomain ? getGhostWalletAddress(subdomain) : null;
    const ghostAddress = walletAddr ? walletAddr.toLowerCase() : tx.to?.toLowerCase() || "";

    // Check if direct ETH transfer
    if (tx.to?.toLowerCase() === ghostAddress && tx.value > BigInt(0)) {
      return {
        verified: true,
        amount: formatEther(tx.value),
        token: "ETH",
        sender: tx.from,
      };
    }

    // Check if USDC transfer (look at logs)
    for (const log of receipt.logs) {
      if (log.address.toLowerCase() === USDC_ADDRESS.toLowerCase()) {
        // Transfer event topic
        if (log.topics[0] === "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef") {
          const to = `0x${log.topics[2]?.slice(26)}`.toLowerCase();
          if (to === ghostAddress) {
            const amount = formatUnits(BigInt(log.data), USDC_DECIMALS);
            return {
              verified: true,
              amount,
              token: "USDC",
              sender: tx.from,
            };
          }
        }
      }
    }

    return { verified: false, error: "Transaction not a tip to ghost wallet" };
  } catch (err) {
    return { verified: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}

export { USDC_ADDRESS, USDC_DECIMALS };
