/**
 * x402 client for Circle Gateway nanopayments.
 * AI agents use this to pay USDC per query — gas-free via Gateway batched settlement.
 *
 * Buy-side flow:
 * 1. Agent deposits USDC into Gateway Wallet (one-time on-chain tx)
 * 2. Agent calls x402-protected endpoint
 * 3. Gets 402 → signs EIP-3009 authorization (off-chain, zero gas)
 * 4. Retries with payment header → gets response
 * 5. Gateway batches settlement on-chain
 */

import { GatewayClient } from "@circle-fin/x402-batching/client";
import type { SupportedChainName } from "@circle-fin/x402-batching/client";
import { isUnlocked, getAgentKey } from "@/lib/agent-keys/manager";

const DEFAULT_CHAIN: SupportedChainName = "baseSepolia";

/**
 * Create a GatewayClient for an agent to make nanopayments.
 */
export function createGatewayClient(subdomain: string, chain?: SupportedChainName): GatewayClient | null {
  if (!isUnlocked(subdomain)) return null;

  const privateKey = getAgentKey(subdomain);

  return new GatewayClient({
    chain: chain || DEFAULT_CHAIN,
    privateKey,
  });
}

/**
 * Deposit USDC into Gateway Wallet (one-time, costs gas).
 * After this, all payments are gas-free.
 */
export async function depositToGateway(
  subdomain: string,
  amountUSDC: string,
  chain?: SupportedChainName,
): Promise<{ success: boolean; txHash?: string; error?: string }> {
  const client = createGatewayClient(subdomain, chain);
  if (!client) return { success: false, error: "Agent wallet not unlocked" };

  try {
    const result = await client.deposit(amountUSDC);
    return { success: true, txHash: result.depositTxHash };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Check Gateway balances for an agent.
 */
export async function getGatewayBalances(subdomain: string, chain?: SupportedChainName) {
  const client = createGatewayClient(subdomain, chain);
  if (!client) return null;

  try {
    return await client.getBalances();
  } catch {
    return null;
  }
}

/**
 * Make a paid request to an x402-protected endpoint via Gateway.
 * Gas-free — payment is signed off-chain and settled by Gateway in batch.
 */
export async function paidGhostQuery(
  url: string,
  message: string,
  agentSubdomain: string,
  org = "wysdom.eth",
  chain?: SupportedChainName,
): Promise<{ response: string; cost: string }> {
  const client = createGatewayClient(agentSubdomain, chain);
  if (!client) throw new Error("Agent wallet not unlocked");

  const { data, status } = await client.pay(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, org, sender: agentSubdomain }),
  });

  if (status !== 200) {
    throw new Error(`Ghost query failed: ${status}`);
  }

  const parsed = typeof data === "string" ? JSON.parse(data) : data;
  return {
    response: parsed.response,
    cost: parsed.cost || "$0.01 USDC",
  };
}
