import { namehash, parseGwei, encodeFunctionData } from "viem";
import { publicClient, getAgentWalletClient } from "./client";
import { FIELD_TO_ENS_KEY } from "./schema";
import { resolverAbi } from "./constants";
import type { Employee } from "@/types/employee";

async function getResolver(name: string): Promise<`0x${string}`> {
  const resolver = await publicClient.getEnsResolver({ name });
  if (!resolver) throw new Error(`No resolver found for ${name}`);
  return resolver;
}

/**
 * Extract the agent subdomain to use for wallet lookup.
 * For "ghost.wysdom.eth", returns "ghost.wysdom.eth".
 * The subdomain is the name being written to.
 */
function getAgentSubdomain(name: string): string {
  return name;
}

/**
 * Set a single text record on an ENS name.
 * Uses the agent's own wallet (looked up by subdomain).
 */
export async function setTextRecord(
  name: string,
  key: string,
  value: string
): Promise<`0x${string}`> {
  const resolver = await getResolver(name);
  const node = namehash(name);
  const subdomain = getAgentSubdomain(name);
  const walletClient = getAgentWalletClient(subdomain);

  console.log(`[ENS Write] ${key} → resolver ${resolver}`);

  const hash = await walletClient.writeContract({
    address: resolver,
    abi: resolverAbi,
    functionName: "setText",
    args: [node, key, value],
    gas: BigInt(500_000),
    maxFeePerGas: parseGwei("1"),
    maxPriorityFeePerGas: parseGwei("0.1"),
  });

  return hash;
}

/**
 * Set multiple text records on an ENS name.
 */
export async function setTextRecords(
  name: string,
  records: Record<string, string>
): Promise<`0x${string}`[]> {
  const hashes: `0x${string}`[] = [];
  for (const [key, value] of Object.entries(records)) {
    const hash = await setTextRecord(name, key, value);
    hashes.push(hash);
  }
  return hashes;
}

/**
 * Set multiple text records in a SINGLE transaction using multicall.
 * All records are batched into one on-chain call — 1 nonce, 1 tx, 1 gas payment.
 */
export async function setTextRecordsBatch(
  name: string,
  records: Record<string, string>
): Promise<`0x${string}`> {
  const resolver = await getResolver(name);
  const node = namehash(name);
  const walletClient = getAgentWalletClient(name);

  const entries = Object.entries(records);
  console.log(`[ENS Batch] Encoding ${entries.length} setText calls into 1 multicall → resolver ${resolver}`);

  const calls = entries.map(([key, value]) =>
    encodeFunctionData({
      abi: resolverAbi,
      functionName: "setText",
      args: [node, key, value],
    })
  );

  const hash = await walletClient.writeContract({
    address: resolver,
    abi: resolverAbi,
    functionName: "multicall",
    args: [calls],
    gas: BigInt(100_000 + 50_000 * entries.length),
    maxFeePerGas: parseGwei("1"),
    maxPriorityFeePerGas: parseGwei("0.1"),
  });

  console.log(`[ENS Batch] Multicall tx sent: ${hash}`);
  return hash;
}

/**
 * Update payment records on an employee's ENS subdomain after a payment
 */
export async function updatePaymentRecords(
  subdomain: string,
  txHash: string,
  amount: number,
  previousTotal: number
): Promise<void> {
  const now = new Date().toISOString().split("T")[0];
  const newTotal = previousTotal + amount;

  await setTextRecords(subdomain, {
    "payment.last_hash": txHash,
    "payment.last_date": now,
    "payment.last_amount": amount.toString(),
    "payment.total_paid": newTotal.toString(),
  });
}

/**
 * Set employee status on their ENS subdomain
 */
export async function setEmployeeStatus(
  subdomain: string,
  status: Employee["status"]
): Promise<`0x${string}`> {
  return setTextRecord(subdomain, "status", status);
}
